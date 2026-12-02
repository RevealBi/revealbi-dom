import { SchemaTypeNames } from "../../Core/Constants/SchemaTypeNames";
import { VisualizationTypes } from "../../Core/Constants/VisualizationTypes";
import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { ContentMode } from "../Enums/ContentMode";
import { VisualizationSettings } from "./VisualizationSettings";

export class AssetVisualizationSettings extends VisualizationSettings {
    constructor() {
        super();
        this.schemaTypeName = SchemaTypeNames.AssetVisualizationSettingsType;
        this.visualizationType = VisualizationTypes.IMAGE;
    }

    @JsonProperty("ContentMode")
    contentMode: ContentMode = ContentMode.AspectFit;

    @JsonProperty("ZoomEnabled")
    zoomEnabled: boolean = false;
}
