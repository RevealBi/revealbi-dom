import { JsonProperty } from "../../../Core/Serialization/Decorators/JsonProperty";
import { SortingType } from "../../Enums/SortingType";

/**
 * Configures a grid column used to sort rows.
 */
export class GridColumnSort {
    constructor()
    constructor(columnName: string, sortDirection?: SortingType)
    constructor(columnName?: string, sortDirection: SortingType = SortingType.Asc) {
        this.columnName = columnName;
        this.sortDirection = sortDirection;
    }

    /**
     * Gets or sets the name of the field used for sorting. Unlike the other grid settings, it is the field's name, not its caption.
     */
    @JsonProperty("ColumnName")
    columnName?: string;

    /**
     * Gets or sets the direction used to sort the column values.
     */
    @JsonProperty("SortDirection")
    sortDirection: SortingType = SortingType.Asc;
}
