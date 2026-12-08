import { JsonProperty } from "../Core/Serialization/Decorators/JsonProperty";
import { DataSourceItem } from "../Data/DataSourceItem";
import { ChartType, GridSummaryType, SortingType } from "./Enums";
import { TabularColumn } from "./Primitives/TabularColumn";
import { GridVisualizationSettings } from "./Settings/GridVisualizationSettings";
import { GridColumnGrouping } from "./Settings/Grid/GridColumnGrouping";
import { GridColumnSettings } from "./Settings/Grid/GridColumnSettings";
import { GridColumnSort } from "./Settings/Grid/GridColumnSort";
import { GridColumnSummary } from "./Settings/Grid/GridColumnSummary";
import { TabularDataDefinition } from "./DataDefinitions/TabularDataDefinition";
import { FieldBase } from "./Primitives/FieldBase";
import { IFilter } from "../Filters/Interfaces/IFilter";
import { Visualization } from "./Visualization";
import { ColumnUtilities } from "./Utilities/ColumnUtilities";
import { GridVisualizationDataSpec } from "./VisualizationSpecs/GridVisualizationDataSpec";
import { IVisualization } from "./Interfaces/IVisualization";
import { VisualizationConverter, GridConversionOptions } from "../Core/Utilities/VisualizationConverter";

export class GridVisualization extends Visualization<GridVisualizationSettings> {

    constructor(title: string, dataSourceItem: DataSourceItem) {
        super(title, dataSourceItem)
        this.settings = new GridVisualizationSettings();
        this.chartType = ChartType.Grid;
    }

    /**
     * Converts a visualization to a GridVisualization.
     * @param sourceViz The source visualization to convert.
     * @param options Optional conversion options.
     * @returns A new GridVisualization instance with the converted data, or null if the visualization cannot be converted (e.g., TextBox, Custom, Image, or Grid types).
     * @example
     * // Convert with only visualization fields
     * const grid = GridVisualization.from(barChart);
     * 
     * // Convert with all data source fields
     * const grid = GridVisualization.from(barChart, { includeAllFields: true });
     */
    static from(sourceViz: IVisualization, options?: GridConversionOptions): GridVisualization | null {
        return VisualizationConverter.toGrid(sourceViz, options);
    }

    @JsonProperty("VisualizationDataSpec", { type: GridVisualizationDataSpec })
    private visualizationDataSpec: GridVisualizationDataSpec = new GridVisualizationDataSpec();

    public get columns(): TabularColumn[] {
        return this.visualizationDataSpec.columns;
    }
    public set columns(value: TabularColumn[]) {
        this.visualizationDataSpec.columns = value;
    }

    setColumn(field: string): this {
        this.columns = ColumnUtilities.createTabularColumns(field);
        return this;
    }

    setColumns(...fields: string[]): this {
        this.columns = ColumnUtilities.createTabularColumns(...fields);
        return this;
    }

    configureSettings(callback: (settings: GridVisualizationSettings) => void): this {
        callback(this.settings);
        return this;
    }

    /**
     * Groups the grid's rows by a field, after any grouping already set; grouping it again replaces its direction.
     * Reveal names a grouped column by its caption; this finds it from the field name.
     * Reveal groups a sorted field in the direction of its sort, so if the field is sorted, its sort takes this direction too,
     * keeping its place among the sorts.
     * @param fieldName The name of the field to group by.
     * @param sortDirection The order of the groups. Asc by default. With None, Reveal groups in the direction of the field's sort, else ascending.
     * @example
     * grid.groupBy("Region").groupBy("Country", SortingType.Desc);
     */
    groupBy(fieldName: string, sortDirection: SortingType = SortingType.Asc): this {
        const caption = this.getColumnCaption(fieldName);
        this.settings.groupedColumns = this.settings.groupedColumns.filter(group => group.columnName !== caption);
        this.settings.groupedColumns.push(new GridColumnGrouping(caption, sortDirection));
        const field = this.findField(fieldName);
        if (field && field.sorting !== SortingType.None && sortDirection !== SortingType.None) {
            field.sorting = sortDirection;
            this.settings.sortedColumns.filter(sort => sort.columnName === fieldName).forEach(sort => sort.sortDirection = sortDirection);
        }
        return this;
    }

    /**
     * Shows a summary of a field's values, such as their sum, in the grid's summary row.
     * Reveal names a summarized column by its caption; this finds it from the field name.
     * A field can have several summaries; adding one it already has changes nothing.
     * @param fieldName The name of the field to summarize.
     * @param summaryType The calculation. Sum by default.
     * @example
     * grid.summarize("Sales").summarize("Orders", GridSummaryType.Count);
     */
    summarize(fieldName: string, summaryType: GridSummaryType = GridSummaryType.Sum): this {
        const caption = this.getColumnCaption(fieldName);
        if (!this.settings.summarizedColumns.some(summary => summary.columnName === caption && summary.summaryType === summaryType)) {
            this.settings.summarizedColumns.push(new GridColumnSummary(caption, summaryType));
        }
        return this;
    }

    /**
     * Sorts the grid's rows by a field, after any sort already set; sorting it again replaces its direction and moves it last.
     * Reveal sorts a grid by the sorting of its fields, and `settings.sortedColumns` only orders those sorts,
     * so this sets both. `SortingType.None` removes the sort. Reveal sorts grouped fields before all others.
     * Reveal groups a sorted field in the direction of its sort, so if the field is grouped, its group takes this direction too.
     * @param fieldName The name of the field to sort by. It must be a field of the grid's data.
     * @param sortDirection The direction of the sort. Asc by default.
     * @example
     * grid.sortBy("Sales", SortingType.Desc).sortBy("Region");
     */
    sortBy(fieldName: string, sortDirection: SortingType = SortingType.Asc): this {
        const field = this.findField(fieldName);
        if (!field) {
            throw new Error(`Cannot sort "${this.title}" by "${fieldName}": its data has no field with that name.`);
        }
        field.sorting = sortDirection;
        const sortedColumns = this.settings.sortedColumns.filter(sort => sort.columnName !== fieldName);
        if (sortDirection !== SortingType.None) {
            sortedColumns.push(new GridColumnSort(fieldName, sortDirection));
        }
        this.settings.sortedColumns = sortedColumns;
        if (sortDirection !== SortingType.None) {
            const caption = this.getColumnCaption(fieldName);
            this.settings.groupedColumns.filter(group => group.columnName === caption).forEach(group => group.sortDirection = sortDirection);
        }
        return this;
    }

    /**
     * Configures the settings of a field's column, such as its width, pinning or hyperlink.
     * Reveal names a column's settings by its caption; this finds them from the field name, and creates them the first time.
     * @param fieldName The name of the column's field.
     * @param callback Changes the column's settings.
     * @example
     * grid.configureColumn("Region", column => column.pinPosition = GridColumnPinPosition.Left);
     */
    configureColumn(fieldName: string, callback: (settings: GridColumnSettings) => void): this {
        const caption = this.getColumnCaption(fieldName);
        let columnSettings = this.settings.columnSettings.find(column => column.columnName === caption);
        if (!columnSettings) {
            columnSettings = new GridColumnSettings(caption);
            this.settings.columnSettings.push(columnSettings);
        }
        callback(columnSettings);
        return this;
    }

    private findField(fieldName: string): FieldBase<IFilter> | undefined {
        return this.dataDefinition instanceof TabularDataDefinition
            ? this.dataDefinition.fields.find(field => field.fieldName === fieldName) as FieldBase<IFilter> | undefined
            : undefined;
    }

    // The caption Reveal names the column by: its user caption, else its label, else its field name.
    private getColumnCaption(fieldName: string): string {
        const field = this.findField(fieldName);
        const userCaption: string | undefined = field?.["userCaption"];
        return [userCaption, field?.fieldLabel].find(caption => caption != null && caption.trim() !== "") ?? fieldName;
    }
}