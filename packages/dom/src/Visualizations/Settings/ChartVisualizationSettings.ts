import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { LegendAlignment } from "../Enums/LegendAlignment";
import { LegendLocation } from "../Enums/LegendLocation";
import { ChartVisualizationSettingsBase } from "./ChartVisualizationSettingsBase";

export abstract class ChartVisualizationSettings extends ChartVisualizationSettingsBase
{
    /// <summary>
    /// Gets or sets if the chart legend is displayed in the RevealView
    /// </summary>
    @JsonProperty("ShowLegends")
    showLegend: boolean = true;

    /**
     * Gets or sets whether the legend is above or below the chart. When not set, Reveal puts it above.
     */
    @JsonProperty("LegendLocation")
    legendLocation?: LegendLocation;

    /**
     * Gets or sets how the legend items are aligned. When not set, Reveal aligns them left.
     */
    @JsonProperty("LegendHorizontalAlignment")
    legendAlignment?: LegendAlignment;

    /// <summary>
    /// Gets or sets the color index for the visualization's starting color. A zero-based index is used to set colors instead of a color name.
    /// For example, an index of 5 would be the 6th color in the color scheme regardless of the theme colors being used.
    /// </summary>
    @JsonProperty("BrushOffsetIndex")
    startColorIndex?: number;
}