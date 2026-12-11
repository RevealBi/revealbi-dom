import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { registerJsonFactory } from "../../Core/Serialization/JsonConstruction";
import { CloneUtility } from "../../Core/Utilities/CloneUtility";
import { DataType } from "../../Enums";
import { IField } from "../../Visualizations";
import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { CsvDataSource, ExcelDataSource, JsonDataSource } from "../DataSources";
import { ExcelFileType, HeaderType } from "../Enums";
import { ColumnConfig } from "../Primitives";

export class RestDataSourceItem extends DataSourceItem {
    private _internalDataSource: DataSource;

    constructor(title: string);
    constructor(title: string, uri: string);
    constructor(title: string, uri: string, dataSource: DataSource);
    constructor(title: string, dataSource: DataSource);
    constructor(title: string, uriOrDataSource?: string | DataSource, dataSource?: DataSource) {
        super(title, new JsonDataSource());
        this.initializeResourceItem(title);
        if (typeof uriOrDataSource === 'string') {
            this._internalDataSource = dataSource ?? new DataSource();
            this.uri = uriOrDataSource;
        } else {
            this._internalDataSource = uriOrDataSource ?? new DataSource();
        }
        this.updateResourceItemDataSource(this._internalDataSource);
    }

    // A copy takes its state from the source, not from a new resource item and data source.
    static { registerJsonFactory(this, () => Object.setPrototypeOf(new DataSourceItem(), RestDataSourceItem.prototype)); }

    /**
     * Gets the data source (JSON, CSV or Excel) the item reads the REST response with. Setting it sets the data source
     * of the REST resource the item wraps, as passing it to the constructor does.
     */
    override get dataSource(): DataSource | null {
        return super.dataSource;
    }
    override set dataSource(value: DataSource | null) {
        this._internalDataSource = value ?? new DataSource();
        this.updateResourceItemDataSource(this._internalDataSource);
    }

    get isAnonymous(): boolean {
        return this.resourceItemDataSource?.properties["_rpUseAnonymousAuthentication"];
    }
    set isAnonymous(value: boolean) {
        if (this.resourceItemDataSource) this.resourceItemDataSource.properties["_rpUseAnonymousAuthentication"] = value;
    }

    get uri(): string {
        return this.resourceItem?.properties["Url"];
    }
    set uri(value: string) {
        if (this.resourceItem) this.resourceItem.properties["Url"] = value;
        if (this.resourceItemDataSource) this.resourceItemDataSource.properties["Url"] = value;
    }

    addHeader(headerType: HeaderType, value: string): void {
        if (!this.resourceItemDataSource) return;

        const propertyKey = "Headers";
        const headerValue = `${this.addDashesToEnumName(HeaderType[headerType])}=${value}`;

        if (!this.resourceItemDataSource.properties[propertyKey]) {
            this.resourceItemDataSource.properties[propertyKey] = [headerValue];
        } else {
            const headers = this.resourceItemDataSource.properties[propertyKey] as string[];
            headers.push(headerValue);
        }
    }

    useCsv(): void {
        this.clearJsonConfig();
        super.dataSource = new CsvDataSource();
        if (this.resourceItemDataSource) this.resourceItemDataSource.properties["Result-Type"] = ".csv";
    }

    useExcel(sheet?: string, fileType: ExcelFileType = ExcelFileType.Xlsx): void {
        this.clearJsonConfig();
        super.dataSource = new ExcelDataSource();

        const fileExt = fileType === ExcelFileType.Xlsx ? ".xlsx" : ".xls";
        if (this.resourceItemDataSource) this.resourceItemDataSource.properties["Result-Type"] = fileExt;

        if (sheet) {
            this.properties["Sheet"] = sheet;
        }
    }

    protected initializeResourceItem(title: string): void {
        this.resourceItemDataSource = new DataSource();
        this.resourceItemDataSource.provider = DataSourceProvider.REST;

        this.resourceItem = new DataSourceItem();
        this.resourceItem.dataSource = this.resourceItemDataSource;
        this.resourceItem.title = title;
    }

    protected override onFieldsPropertyChanged(fields: IField[]): void {
        if (this.parameters) this.parameters["config"] = buildJsonConfig(fields);
    }

    protected updateResourceItemDataSource(dataSource: DataSource): void {
        if (!this.resourceItemDataSource) return;

        // A loaded item's resource data source is the document's own, which other visualizations and filters can use,
        // so switching to another data source changes a copy of it. Keeping the same one changes it in place.
        const resource = this.resourceItemDataSource.id === dataSource.id
            ? this.resourceItemDataSource
            : CloneUtility.clone(this.resourceItemDataSource);
        resource.id = dataSource.id;
        resource.title = dataSource.title ?? this.resourceItem?.title;
        resource.subtitle = dataSource.subtitle ?? this.resourceItem?.subtitle;
        resource.copySettingsFrom(dataSource);
        this.resourceItemDataSource = resource;
        if (this.resourceItem) this.resourceItem.dataSource = resource;
    }

    private clearJsonConfig(): void {
        if (this.parameters && this.parameters["config"]) {
            delete this.parameters["config"];
        }
    }

    private addDashesToEnumName(name: string): string {
        return name.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '');
    }
}

/** The JSON provider's column config for the fields, which a JSON item needs to load its data. */
export function buildJsonConfig(fields: IField[]): Record<string, any> {
    const config: Record<string, any> = {};
    const columnConfigs: ColumnConfig[] = [];

    for (const field of fields) {
        if (!field) continue;

        const columnConfig = new ColumnConfig();
        columnConfig.key = field.fieldName;
        if ((field as any).dataType === DataType.Number) {
            columnConfig.type = 1;
        } else if ((field as any).dataType === DataType.Date) {
            columnConfig.type = 2;
        } else if ((field as any).dataType === DataType.DateTime) {
            columnConfig.type = 3;
        } else if ((field as any).dataType === DataType.Time) {
            columnConfig.type = 4;
        } else {
            columnConfig.type = 0;
        }
        columnConfigs.push(columnConfig);
    }

    config["iterationDepth"] = 0;
    config["columnsConfig"] = columnConfigs;
    return config;
}
