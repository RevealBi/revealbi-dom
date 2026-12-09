import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { Alignment } from "../Enums/Alignment";
import { FontSize } from "../Enums/FontSize";
import { GridColumnSettings } from "./Grid/GridColumnSettings";
import { GridVisualizationStyle } from "./Grid/GridVisualizationStyle";
import { VisualizationSettings } from "./VisualizationSettings";

export abstract class GridVisualizationSettingsBase extends VisualizationSettings {


    /**
     * Gets or sets the appearance and behavior settings for individual grid columns.
     * A column is identified by its field name, not its caption.
     */
    @JsonProperty("VisualizationColumns", { type: GridColumnSettings })
    public columnSettings: GridColumnSettings[] = [];

    /**
     * Gets or sets the alignment of text in a date field.
     */
    public get DateFieldAlignment(): Alignment {
        return this.style.dateAlignment;
    }

    public set DateFieldAlignment(value: Alignment) {
        this.style.dateAlignment = value;
    }

    /**
     * Gets or set the size of the font.
     */
    @JsonProperty("FontSize")
    public fontSize: FontSize = FontSize.Small;

    /**
     * Gets or sets the HideGrandTotals setting. Reveal writes it on every grid, pivot and sparkline,
     * and reads it only when it converts a legacy XMLA grid into a pivot; it is kept so a load and
     * save doesn't drop it. Setting it doesn't show or hide totals: a grid's summary row comes from
     * summarizedColumns and a pivot's grand totals from showGrandTotals.
     */
    @JsonProperty("HideGrandTotals")
    public hideGrandTotals: boolean = false;

    /**
     * Gets or sets the alignment of text in a number field.
     */
    public get NumericFieldAlignment(): Alignment {
        return this.style.numericAlignment;
    }

    public set NumericFieldAlignment(value: Alignment) {
        this.style.numericAlignment = value;
    }

    /**
     * Gets or sets the alignment of text in a text field.
     */
    public get TextFieldAlignment(): Alignment {
        return this.style.textAlignment;
    }

    public set TextFieldAlignment(value: Alignment) {
        this.style.textAlignment = value;
    }

    @JsonProperty("Style", { type: GridVisualizationStyle })
    protected style: GridVisualizationStyle = new GridVisualizationStyle();
}
