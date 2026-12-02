import { describe, expect, it } from "vitest";
import { AssetVisualizationSettings, ContentMode, DataSourceItem, ImageVisualization, JsonConvert, RdashDocument, TextField } from "../../index";

describe("AssetVisualizationSettings", () => {
    it("fits the image without zoom by default", () => {
        const settings = new AssetVisualizationSettings();

        expect(settings.contentMode).toBe(ContentMode.AspectFit);
        expect(settings.zoomEnabled).toBe(false);
        expect(JSON.parse(JsonConvert.serialize(settings))).toEqual({
            _type: "AssetVisualizationSettingsType",
            VisualizationType: "IMAGE",
            ContentMode: "AspectFit",
            ZoomEnabled: false
        });
    });

    it("writes the content mode by name and the zoom flag", () => {
        const settings = new AssetVisualizationSettings();
        settings.contentMode = ContentMode.FullSize;
        settings.zoomEnabled = true;

        expect(JSON.parse(JsonConvert.serialize(settings))).toEqual({
            _type: "AssetVisualizationSettingsType",
            VisualizationType: "IMAGE",
            ContentMode: "FullSize",
            ZoomEnabled: true
        });
    });

    it("keeps the content mode and zoom of a loaded image", () => {
        const item = new DataSourceItem("Images");
        item.fields = [new TextField("Url")];
        const document = new RdashDocument("Images");
        document.visualizations = [new ImageVisualization("Image", item).setUrl("Url")];
        const json: any = document.toJson();
        json.Widgets[0].VisualizationSettings.ContentMode = "AspectFill";
        json.Widgets[0].VisualizationSettings.ZoomEnabled = true;

        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));
        const saved: any = loaded.toJson();

        const settings = (loaded.visualizations[0] as ImageVisualization).settings;
        expect(settings.contentMode).toBe(ContentMode.AspectFill);
        expect(settings.zoomEnabled).toBe(true);
        expect(saved.Widgets[0].VisualizationSettings).toMatchObject({ ContentMode: "AspectFill", ZoomEnabled: true });
    });
});
