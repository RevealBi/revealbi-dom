import { Guid } from "../Core/Guid";
import { dataSpecConverter } from "../Core/Serialization/Converters/DataSpecConverter";
import { JsonProperty } from "../Core/Serialization/Decorators/JsonProperty";
import { readUnmodeledJson } from "../Core/Serialization/JsonConvert";
import { DataSourceItem } from "../Data";
import { ResourceDataDefinition } from "./DataDefinitions/ResourceDataDefinition";
import { TabularDataDefinition } from "./DataDefinitions/TabularDataDefinition";
import { XmlaDataDefinition } from "./DataDefinitions/XmlaDataDefinition";
import { ChartType } from "./Enums";
import { IDataDefinition } from "./Interfaces/IDataDefinition";
import { IVisualization } from "./Interfaces/IVisualization";
import { AdditionalTable, DateField, DateTimeField, DimensionColumn, DimensionDataField, FieldBase } from "./Primitives";
import { ColumnUtilities } from "./Utilities/ColumnUtilities";
import { CloneUtility } from "../Core/Utilities/CloneUtility";
import { IFilter, DashboardDateFilter, DashboardDataFilter, DashboardDateFilterBinding, DashboardDataFilterBinding, BindingBase, VisualizationFilter } from "../Filters";


export abstract class VisualizationBase implements IVisualization {

    constructor(title: string, dataSourceItem: DataSourceItem | null) {
        this.title = title;
        this.initializeDataDefinition(dataSourceItem);
    }

    @JsonProperty("Id")
    id: string = Guid.newGuid();

    @JsonProperty("CustomBackgroundColor")
    backgroundColor?: string;

    @JsonProperty("Title")
    title?: string;

    @JsonProperty("Description")
    description?: string;

    @JsonProperty("DataSpec", { converter: dataSpecConverter })
    dataDefinition!: IDataDefinition;

    get filterBindings(): BindingBase[] | undefined {
        return this.dataDefinition?.bindings?.bindings;
    }
    set filterBindings(value: BindingBase[]) {
        if (this.dataDefinition.bindings) {
            this.dataDefinition.bindings.bindings = value;
        }
    }

    //todo: is it possible to create a Filters property that can properly handle both Tabular and Xmla data specs?
    get filters(): VisualizationFilter[] {
        if (this.dataDefinition instanceof TabularDataDefinition) {
            return this.dataDefinition.quickFilters;
        } else {
            //todo: implement this for Xmla data specs
            return [];
        }
    }
    set filters(value: VisualizationFilter[]) {
        if (this.dataDefinition instanceof TabularDataDefinition) {
            this.dataDefinition.quickFilters = value;
        } else {
            //todo: implement this for Xmla data specs
        }
    }

    @JsonProperty("IsTitleVisible")
    isTitleVisible: boolean = true;

    @JsonProperty("ColumnSpan")
    columnSpan: number = 10;

    @JsonProperty("RowSpan")
    rowSpan: number = 20;

    // 10x20 is the size of a new visualization; Reveal loads a missing ColumnSpan or RowSpan as 0.
    private [readUnmodeledJson](json: Record<string, any>) {
        if (!json.hasOwnProperty("ColumnSpan")) this.columnSpan = 0;
        if (!json.hasOwnProperty("RowSpan")) this.rowSpan = 0;
    }

    private _chartType: ChartType = ChartType.Unknown;
    public get chartType(): ChartType {
        return this._chartType;
    }
    protected set chartType(value: ChartType) {
        this._chartType = value;
    }

    protected initializeDataDefinition(dataSourceItem: DataSourceItem | null) {
        if (dataSourceItem != null) {
            if (dataSourceItem.hasTabularData) {
                this.dataDefinition = new TabularDataDefinition();
            }
            else if (dataSourceItem.hasAsset) {
                this.dataDefinition = new ResourceDataDefinition();
            }
            else {
                this.dataDefinition = new XmlaDataDefinition();
            }

            this.updateDataSourceItem(dataSourceItem);
        }
    }

    private updateDataSourceItem(dataSourceItem: DataSourceItem) {
        if (this.dataDefinition == null || dataSourceItem == null)
            return;

        this.dataDefinition.dataSourceItem = dataSourceItem;
        if (this.dataDefinition instanceof TabularDataDefinition) {
            this.dataDefinition.fields = dataSourceItem.fields.map(field => CloneUtility.clone(field));
            this.dataDefinition.additionalTables = dataSourceItem["joinTables"].map(joinTable => {
                const dataDefinition = joinTable.dataDefinition ? CloneUtility.clone(joinTable.dataDefinition) : new TabularDataDefinition();
                dataDefinition.dataSourceItem = joinTable.dataSourceItem;
                dataDefinition.fields = CloneUtility.clone(joinTable.fields);

                const additionalTable = new AdditionalTable();
                additionalTable.alias = joinTable.alias;
                additionalTable.dataDefinition = dataDefinition;
                additionalTable.joinConditions = CloneUtility.clone(joinTable.joinConditions);
                return additionalTable;
            });
        }
    }

    /**
     * Creates a dimension column for a label, row, column or category. A field bound by name that the
     * data source item declares as a DateField becomes a date dimension with the default aggregation.
     */
    protected createDimensionColumn(field: string | DimensionDataField): DimensionColumn {
        if (typeof field === "string" && this.isDateField(field)) {
            return ColumnUtilities.createDateDimensionColumn(field);
        }
        return ColumnUtilities.createDimensionColumn(field);
    }

    protected createDimensionColumns(...fields: (string | DimensionDataField)[]): DimensionColumn[] {
        return fields.map(field => this.createDimensionColumn(field));
    }

    private isDateField(fieldName: string): boolean {
        return this.dataDefinition instanceof TabularDataDefinition
            && this.dataDefinition.fields.some(field => field.fieldName === fieldName && field instanceof DateField);
    }

    setPosition(rowSpan: number, columnSpan: number): this {
        this.rowSpan = rowSpan;
        this.columnSpan = columnSpan;
        return this;
    }

    /**
     * Sets the data filter of a field of the data source item: it filters the source rows before they are aggregated.
     * To keep the top or bottom categories by an aggregated value, set the value's `NumberDataField.filter` instead.
     */
    addDataFilter(fieldName: string, filter: IFilter): this {
        if (this.dataDefinition instanceof TabularDataDefinition) {
            const field = this.dataDefinition.fields.find(x => x.fieldName === fieldName);
            if (field) {
                const filterField = field as FieldBase<IFilter>;
                filterField.dataFilter = filter;
            }
        }
        return this;
    }

    connectDashboardFilter(dashboardFilter: DashboardDateFilter | DashboardDataFilter, fieldName?: string): this {
        if (dashboardFilter instanceof DashboardDateFilter) {
            this.filterBindings?.push(new DashboardDateFilterBinding(dashboardFilter, fieldName ?? this.getOnlyDateFieldName()))
        } else {
            const binding = fieldName ? new DashboardDataFilterBinding(dashboardFilter, fieldName) : new DashboardDataFilterBinding(dashboardFilter);
            this.filterBindings?.push(binding)
        }
        return this;
    }

    connectDashboardFilters(...dashboardFilters: (DashboardDateFilter | DashboardDataFilter)[]): this {
        dashboardFilters.forEach(filter => this.connectDashboardFilter(filter));
        return this;
    }

    private getOnlyDateFieldName(): string {
        const fields = this.dataDefinition instanceof TabularDataDefinition
            ? this.dataDefinition.fields
            : this.dataDefinition?.dataSourceItem?.fields ?? [];
        const dateFields = fields.filter(field => field instanceof DateField || field instanceof DateTimeField);
        if (dateFields.length > 1) {
            // Without a field name, a date filter used to bind a field called "Date": keep doing that when the item has one.
            const named = dateFields.find(field => field.fieldName === "Date");
            if (named) return named.fieldName;
        }
        if (dateFields.length !== 1) {
            const found = dateFields.length === 0 ? "has no date field" : `has ${dateFields.length} date fields and none is named "Date"`;
            throw new Error(`Cannot connect a dashboard date filter to "${this.title}": its data source item ${found}. Pass the field name to connectDashboardFilter(filter, fieldName).`);
        }
        return dateFields[0].fieldName;
    }
}
