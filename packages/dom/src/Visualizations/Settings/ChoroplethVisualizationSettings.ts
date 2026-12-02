import { SchemaTypeNames } from "../../Core/Constants/SchemaTypeNames";
import { VisualizationTypes } from "../../Core/Constants/VisualizationTypes";
import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { PrimitiveArray } from "../../Core/Serialization/Interfaces/PrimitiveArray";
import { MapColorStyle } from "../Enums/MapColorStyle";
import { MapDataLocale } from "../Enums/MapDataLocale";
import { MapLabelStyle } from "../Enums/MapLabelStyle";
import { MapLabelVisibility } from "../Enums/MapLabelVisibility";
import { MapVisualizationSettingsBase } from "./MapVisualizationSettingsBase";

export class ChoroplethVisualizationSettings extends MapVisualizationSettingsBase {
    constructor() {
        super();
        this.schemaTypeName = SchemaTypeNames.ChoroplethMapVisualizationSettingsType;
        this.visualizationType = VisualizationTypes.CHOROPLETH_MAP;
    }

    /**
    * Gets or sets how the map color will be applied to regions that contain data.
    */
    @JsonProperty("ColorizationStyle")
    colorStyle: MapColorStyle = MapColorStyle.RangeOfValues;

    /**
    * Gets or sets whether labels will be displayed on the regions.
    */
    @JsonProperty("LabelVisibility")
    labelVisibility: MapLabelVisibility = MapLabelVisibility.HasValues;

    /**
    * Gets or sets whether the labels are displayed as abbrevaited geographical names, or as values.
    */
    @JsonProperty("LabelStyle")
    labelStyle: MapLabelStyle = MapLabelStyle.LocationAbbreviation;

    /**
    * Gets or sets the language locale to use for the map.
    */
    @JsonProperty("DataLocale")
    dataLocale: MapDataLocale = MapDataLocale.English;

    // The map of each drill-down level, as the Reveal editor writes it. Not modeled yet: kept as written.
    private regionList?: string[];

    // The editor starts the list over with the new region when the region changes, and Reveal uses
    // the region when the list is missing, so a list that no longer starts with it is left out.
    @JsonProperty("Regions", { type: PrimitiveArray })
    private get regions(): string[] | undefined {
        return this.regionList?.[0] === this.region ? this.regionList : undefined;
    }
    private set regions(value: string[] | undefined) {
        this.regionList = value ?? undefined;
    }
}