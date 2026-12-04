import { SchemaTypeNames } from "../Core/Constants/SchemaTypeNames";
import { Guid } from "../Core/Guid";
import { SchemaType } from "../Core/SchemaType";
import { JsonProperty } from "../Core/Serialization/Decorators/JsonProperty";
import { JsonRecord } from "../Core/Serialization/Interfaces/JsonRecord";
import { CloneUtility } from "../Core/Utilities/CloneUtility";
import { IField } from "../Visualizations/Interfaces/IField";
import { JoinCondition } from "../Visualizations/Primitives/JoinCondition";
import { DataSource } from "./DataSource";
import { IProcessDataOnServer } from "./Interfaces/IProcessDataOnServer";
import type { TabularDataDefinition } from "../Visualizations/DataDefinitions/TabularDataDefinition";

export class DataSourceItem extends SchemaType {
    private _id: string = Guid.newGuid();
    private _subtitle?: string;
    private _dataSource: DataSource | null = null;
    private _fields: IField[] = [];

    constructor(title?: string, dataSource?: DataSource) {
        super();
        this.schemaTypeName = SchemaTypeNames.DataSourceItemType;

        //if there is a title, then the end user created this DataSourceItem via the API (instead of the JSON parser)
        //only in that case, we need to create a DataSource for the new DataSourceItem if it isn't provided already
        if (title) { 
            this.initialize(dataSource ?? new DataSource, title ?? "");
        }
    }

    @JsonProperty("Id")
    get id(): string {
        return this._id;
    }
    set id(value: string) {
        this._id = value ? value : Guid.newGuid();
        if (this.resourceItem) { //if we are dealing with a resource item, set the id on the resource item to be the same
            this.resourceItem.id = this._id;
        }
    }

    @JsonProperty("Title")
    title?: string;

    @JsonProperty("Subtitle")
    get subtitle(): string | undefined {
        return this._subtitle;
    }
    set subtitle(value: string | undefined) {
        this._subtitle = value;
        if (this.resourceItem) {
            this.resourceItem.subtitle = value;
        }
    }

    @JsonProperty("DataSourceId")
    dataSourceId?: string;

    @JsonProperty("HasTabularData")
    hasTabularData: boolean = true;

    @JsonProperty("HasAsset")
    hasAsset: boolean = false;

    @JsonProperty("Properties", { type: JsonRecord })
    properties: Record<string, any> = {};

    @JsonProperty("Settings", { type: JsonRecord })
    settings?: Record<string, any>;

    @JsonProperty("Parameters", { type: JsonRecord })
    parameters: Record<string, any> = {};

    @JsonProperty("ResourceItem", { type: DataSourceItem })
    resourceItem?: DataSourceItem;

    IsXmla: boolean = !this.hasTabularData && !this.hasAsset;

    get fields(): IField[] {
        return this._fields;
    }
    set fields(value: IField[]) {
        this._fields = value;
        this.onFieldsPropertyChanged(this._fields);
    }

    protected onFieldsPropertyChanged(fields: IField[]) {
        // Implement logic if needed when fields change
    }

    get dataSource(): DataSource | null {
        return this._dataSource;
    }
    set dataSource(value: DataSource | null) {
        this.setDataSource(value);
    }

    // Subclasses can change what assigning `dataSource` means; the item's own initialization always sets the item's data source.
    private setDataSource(value: DataSource | null) {
        this._dataSource = value;
        this.dataSourceId = value?.id;
    }

    resourceItemDataSource?: DataSource;

    // The tables joined to this item. A visualization created from the item writes them as its AdditionalTables.
    private joinTables: JoinTable[] = [];

    /**
     * Joins another data source item to this one, so a visualization created from this item can use the fields of both.
     * The joined item's fields are added to this item's fields as `alias.fieldName`.
     * @param alias The alias of the joined table, which prefixes its field names.
     * @param leftFieldName The field of this item to join on. `[name]` and `alias.[name]` are kept as written, whatever dots `name`
     * has. An unbracketed name that starts with the alias of a table joined before, such as `alias.name`, is that table's field;
     * any other unbracketed name is the whole name of a field of this item, so `X.name` becomes `[X.name]` when no table `X` was joined.
     * @param rightFieldName The field of the joined item to join on: `name`, `[name]`, `alias.name` or `alias.[name]`, all written
     * `alias.[name]`. An unbracketed name that doesn't start with the alias is the field's whole name, whatever dots it has, and so
     * is a bracketed one: `[alias.name]` becomes `alias.[alias.name]`.
     * @param dataSourceItem The data source item to join.
     * @throws Error when the right field name is `X.[name]` and `X` is not the alias.
     */
    join(alias: string, leftFieldName: string, rightFieldName: string, dataSourceItem: DataSourceItem): void;
    /**
     * Joins another data source item to this one on one or more conditions, so a visualization created from this item can use the fields of both.
     * The joined item's fields are added to this item's fields as `alias.fieldName`.
     * @param alias The alias of the joined table, which prefixes its field names.
     * @param joinConditions The fields to join on: the left field from this item, the right field from the joined item, written as
     * for the other overload.
     * @param dataSourceItem The data source item to join.
     * @throws Error when a right field name is `X.[name]` and `X` is not the alias.
     */
    join(alias: string, joinConditions: JoinCondition[], dataSourceItem: DataSourceItem): void;
    join(alias: string, leftOrConditions: string | JoinCondition[], rightOrItem: string | DataSourceItem, dataSourceItem?: DataSourceItem): void {
        const conditions = typeof leftOrConditions === "string"
            ? [new JoinCondition(leftOrConditions, rightOrItem as string)]
            : leftOrConditions;
        const joinedItem = (typeof leftOrConditions === "string" ? dataSourceItem : rightOrItem) as DataSourceItem;

        // Formatted first, so a rejected field name leaves both items as they were.
        const joinConditions = conditions.map(condition => new JoinCondition(
            this.formatLeftJoinFieldName(condition.leftFieldName ?? ""),
            formatRightJoinFieldName(condition.rightFieldName ?? "", alias)));

        disableProcessDataOnServer(this);
        disableProcessDataOnServer(joinedItem);

        // A field already added, by joining the same alias before, is added once, as Reveal.Sdk.Dom writes it.
        for (const field of CloneUtility.clone(joinedItem.fields)) {
            field.fieldName = `${alias}.${field.fieldName}`;
            (field as any)["tableAlias"] = alias;
            if (!this.fields.some(existing => existing.fieldName === field.fieldName)) {
                this.fields.push(field);
            }
        }

        this.joinTables.push({ alias, joinConditions, dataSourceItem: joinedItem, fields: CloneUtility.clone(joinedItem.fields) });
    }

    // "[name]" and "alias.[name]" are kept as written, whatever dots the name has, even when the alias isn't a table joined
    // here. A name that starts with the alias of a table joined before ("alias.name", the longest alias when several match)
    // is that table's field; any other name is a field of this item.
    private formatLeftJoinFieldName(fieldName: string): string {
        if (isBracketed(fieldName) || isAliasQualified(fieldName)) {
            return fieldName;
        }
        let alias: string | undefined;
        for (const table of this.joinTables) {
            if (fieldName.startsWith(`${table.alias}.`) && (alias === undefined || table.alias.length > alias.length)) {
                alias = table.alias;
            }
        }
        if (alias !== undefined) {
            return `${alias}.[${fieldName.substring(alias.length + 1)}]`;
        }
        return `[${fieldName}]`;
    }


    private initialize(dataSource: DataSource, title: string) {
        this.initializeDataSource(this.createDataSourceInstance(dataSource), title);
        this.initializeDataSourceItem(title);
    }

    protected createDataSourceInstance(dataSource: DataSource): DataSource {
        return dataSource;
    }

    protected initializeDataSource(dataSource: DataSource, title: string) {
        this.setDataSource(dataSource);

        if (!dataSource.title) {
            dataSource.title = title;
        }
    }

    protected initializeDataSourceItem(title: string) {
        this.title = title;
    }

    protected create<T extends DataSource>(ctor: new () => T, dataSource: DataSource): T {
        if (dataSource instanceof ctor) {
            return dataSource as T;
        }

        const newDataSource = new ctor();
        newDataSource.id = dataSource.id;
        newDataSource.title = dataSource.title;
        newDataSource.subtitle = dataSource.subtitle;
        newDataSource.copySettingsFrom(dataSource);
        return newDataSource;
    }
}

export interface JoinTable {
    alias: string;
    joinConditions: JoinCondition[];
    dataSourceItem: DataSourceItem;
    fields: IField[];
    // The joined table's data definition as a loaded dashboard declares it, which a visualization created from the item
    // copies, so it keeps what the joined data is (its transposition, for one) besides its item and fields.
    dataDefinition?: TabularDataDefinition;
}

function isBracketed(fieldName: string): boolean {
    return fieldName.startsWith("[") && fieldName.endsWith("]");
}

// "alias.[name]": an alias without brackets, then the bracketed field name.
function isAliasQualified(fieldName: string): boolean {
    const nameStart = fieldName.indexOf(".[");
    const alias = fieldName.substring(0, nameStart);
    return nameStart > 0 && fieldName.endsWith("]") && !alias.includes("[") && !alias.includes("]");
}

// The right field always belongs to the joined table: "alias.[name]" is kept as written, "[name]" and "alias.name" become
// "alias.[name]", and any other name is the field's whole name, whatever dots it has. "X.[name]" with another alias is
// rejected, since it names a field of another table.
function formatRightJoinFieldName(fieldName: string, alias: string): string {
    const prefix = `${alias}.`;
    if (fieldName.startsWith(`${prefix}[`) && fieldName.endsWith("]")) {
        return fieldName;
    }
    if (isAliasQualified(fieldName)) {
        throw new Error(`Invalid right field name format: ${fieldName}`);
    }
    if (isBracketed(fieldName)) {
        return `${prefix}${fieldName}`;
    }
    if (fieldName.startsWith(prefix)) {
        return `${prefix}[${fieldName.substring(prefix.length)}]`;
    }
    return `${prefix}[${fieldName}]`;
}

// Reveal joins the data itself, so neither item can have its query processed by the database.
function disableProcessDataOnServer(dataSourceItem: DataSourceItem): void {
    if ("processDataOnServer" in dataSourceItem) {
        (dataSourceItem as DataSourceItem & IProcessDataOnServer).processDataOnServer = false;
    }
}
