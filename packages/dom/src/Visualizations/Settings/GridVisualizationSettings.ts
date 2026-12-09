import { SchemaTypeNames } from "../../Core/Constants/SchemaTypeNames";
import { VisualizationTypes } from "../../Core/Constants/VisualizationTypes";
import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { GridColumnGrouping } from "./Grid/GridColumnGrouping";
import { GridColumnSort } from "./Grid/GridColumnSort";
import { GridColumnSummary } from "./Grid/GridColumnSummary";
import { GridVisualizationSettingsBase } from "./GridVisualizationSettingsBase";

export class GridVisualizationSettings extends GridVisualizationSettingsBase {
    constructor() {
        super();
        this.schemaTypeName = SchemaTypeNames.GridVisualizationSettingsType;
        this.visualizationType = VisualizationTypes.GRID;
    }

    /**
     * Gets or sets the columns used to group rows, in grouping priority order.
     */
    @JsonProperty("GroupedColumns", { type: GridColumnGrouping })
    groupedColumns: GridColumnGrouping[] = [];

    /**
     * Gets or sets the order of the grid's sorts. Reveal sorts a grid by the sorting of its fields and only uses this list
     * to order those sorts: an entry whose field isn't sorted is dropped. Use `GridVisualization.sortBy` to set both.
     */
    @JsonProperty("SortedColumns", { type: GridColumnSort })
    sortedColumns: GridColumnSort[] = [];

    /**
     * Gets or sets the columns that display summary calculations.
     */
    @JsonProperty("SummarizedColumns", { type: GridColumnSummary })
    summarizedColumns: GridColumnSummary[] = [];

    /**
     * Gets or sets the grid's HideGrandTotals setting. Reveal writes it on every grid and
     * current grids don't read it; it is kept so a load and save doesn't drop it.
     * A grid's summary row comes from summarizedColumns.
     */
    @JsonProperty("HideGrandTotals")
    hideGrandTotals: boolean = false;

    /**
     * Gets or sets whether the grid should have paging enabled.
     * Paging is supported only when ProcessDataOnServer is set to true and is not compatible with Data Blending.
     * Supported data sources include: Athena, BigQuery, MySQL, Oracle, PostgreSQL, SQL Server, and SyBase.
     */
    @JsonProperty("PagedRows")
    isPagingEnabled: boolean = false;

    /**
     * Gets or sets the number of rows to display in the grid.
     */
    @JsonProperty("PagedRowsSize")
    pageSize: number = 50;

    /**
     * Gets whether the first column in the grid is fixed.
     */
    get isFirstColumnFixed(): boolean {
        return this.style.fixedLeftColumns;
    }

    /**
     * Sets whether the first column in the grid is fixed.
     */
    set isFirstColumnFixed(value: boolean) {
        this.style.fixedLeftColumns = value;
    }
}
