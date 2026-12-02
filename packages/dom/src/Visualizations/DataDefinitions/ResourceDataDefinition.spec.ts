import { describe, expect, it } from "vitest";
import { ImageVisualization, JsonConvert, RdashDocument } from "../../index";
import { ResourceDataDefinition } from "./ResourceDataDefinition";

const url = "https://static.wikia.nocookie.net/thomas-and-twilight-sparkles-adventures/images/f/f7/Madagascar_Penguins_-_1280x797_(1).png";

const dashboard = () => ({
    Title: "Madagascar", ThemeName: "rvDashboardMountainTheme", FormatVersion: 6, UseAutoLayout: true, Tags: "newdash",
    Widgets: [{
        Id: "a4f929fc-12ef-4256-ad1a-49613b039af5", RowSpan: 30, ColumnSpan: 30, IsTitleVisible: true, Title: "Madagascar_Penguins",
        DataSpec: {
            _type: "ResourceDataSpecType",
            DataSourceItem: {
                _type: "DataSourceItemType", Id: "e97e10ef_6ce35a55-4829-41d3-96d9-f9ca943262af_Madagascar_Penguins_-_1280x797_%281%29.png", Title: "Madagascar_Penguins",
                DataSourceId: "__ASSET", HasTabularData: false, HasAsset: true, Properties: { IsImage: true, IsAsset: true, FileType: "Image" }, Parameters: {},
                ResourceItem: {
                    _type: "DataSourceItemType", Id: `${url}_item`, Title: "Madagascar_Penguins_-_1280x797_%281%29.png",
                    DataSourceId: "e97e10ef_6ce35a55-4829-41d3-96d9-f9ca943262af_resource", HasTabularData: false, HasAsset: false, Properties: { Url: url }, Parameters: {}
                }
            },
            Expiration: 120
        },
        VisualizationSettings: { _type: "AssetVisualizationSettingsType", VisualizationType: "IMAGE", ContentMode: "AspectFit", ZoomEnabled: true },
        VisualizationDataSpec: { _type: "AssetVisualizationDataSpecType" }
    }],
    DataSources: [
        { _type: "DataSourceType", Id: "__ASSET", Provider: "ASSET_PROVIDER", Description: "Madagascar_Penguins", Properties: { IsAsset: true, IsImage: true, FileType: "Image" } },
        { _type: "DataSourceType", Id: "e97e10ef_6ce35a55-4829-41d3-96d9-f9ca943262af_resource", Provider: "WEBSERVICE", Properties: { _rpUseAnonymousAuthentication: true, Url: url } }
    ],
    GlobalFilters: [],
    GlobalVariables: []
});

describe("ResourceDataDefinition", () => {
    it("sets the schema type and defaults when created", () => {
        const definition = new ResourceDataDefinition();

        expect(JsonConvert.serializeObject(definition)["_type"]).toBe("ResourceDataSpecType");
        expect(definition.dataSourceItem).toBeUndefined();
        expect(definition.cacheExpiration).toBe(1440);
    });

    it("loads and saves a visualization over a web resource item", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard()));

        const visualization = document.visualizations[0];
        expect(visualization).toBeInstanceOf(ImageVisualization);
        expect(visualization.dataDefinition).toBeInstanceOf(ResourceDataDefinition);
        expect(visualization.dataDefinition.cacheExpiration).toBe(120);

        const saved: any = RdashDocument.loadFromJson(document.toJsonString()).toJson();
        expect(saved.Widgets[0].DataSpec).toEqual({ ...dashboard().Widgets[0].DataSpec, Bindings: { Bindings: [] } });
    });
});
