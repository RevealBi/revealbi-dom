import { describe, expect, it } from "vitest";
import {
    BulletGraphVisualization, ChoroplethVisualization, CircularGaugeVisualization, DataSourceItem, IVisualization,
    LinearGaugeVisualization, NumberField, RdashDocument, TextField
} from "../../index";

type VisualizationType = new (title: string, dataSourceItem: DataSourceItem) => IVisualization;

const document = (type: VisualizationType) => {
    const data = new DataSourceItem("Data");
    data.fields = [new TextField("State"), new NumberField("Amount")];
    const result = new RdashDocument("Doc");
    result.visualizations = [new type("Viz", data)];
    return result;
};
const settingsJson = (json: any): any => json.Widgets[0].VisualizationSettings;
const roundTrip = (json: any): any => RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

describe("gauge value formatting", () => {
    const gauges: [string, VisualizationType][] = [
        ["linear", LinearGaugeVisualization], ["circular", CircularGaugeVisualization], ["bullet graph", BulletGraphVisualization]
    ];

    it.each(gauges)("leaves it out of a %s gauge by default", (_, type) => {
        expect(settingsJson(document(type).toJson())).not.toHaveProperty("SingleValueFormattingEnabled");
    });

    it.each(gauges)("keeps it turned off in a %s gauge through load and save", (_, type) => {
        const json: any = document(type).toJson();
        settingsJson(json).SingleValueFormattingEnabled = false;
        expect(settingsJson(roundTrip(json)).SingleValueFormattingEnabled).toBe(false);
    });

    it.each(gauges)("keeps it turned on in a %s gauge without adding conditional formatting to its value", (_, type) => {
        const gauge = document(type);
        (gauge.visualizations[0] as any).setValue("Amount");
        const json: any = gauge.toJson();
        settingsJson(json).SingleValueFormattingEnabled = true;
        const saved = roundTrip(json);
        expect(settingsJson(saved).SingleValueFormattingEnabled).toBe(true);
        expect(settingsJson(saved).GaugeBands).toHaveLength(3);
        expect(saved.Widgets[0].VisualizationDataSpec.Value[0].SummarizationField).not.toHaveProperty("ConditionalFormatting");
    });
});

describe("choropleth regions", () => {
    const choropleth = (map: string, regions?: string[]) => {
        const json: any = document(ChoroplethVisualization).toJson();
        Object.assign(settingsJson(json), { Region: map }, regions ? { Regions: regions } : {});
        return json;
    };

    it("leaves them out by default", () => {
        const visualization = document(ChoroplethVisualization);
        (visualization.visualizations[0] as ChoroplethVisualization).map = "USA States";
        expect(settingsJson(visualization.toJson())).not.toHaveProperty("Regions");
    });

    it("keeps the regions the editor wrote through load and save", () => {
        expect(settingsJson(roundTrip(choropleth("USA States", ["USA States"]))).Regions).toEqual(["USA States"]);
    });

    it("leaves out regions that no longer start with the map, so Reveal uses the map", () => {
        const loaded = RdashDocument.loadFromJson(JSON.stringify(choropleth("USA States", ["USA States"])));
        (loaded.visualizations[0] as ChoroplethVisualization).map = "WorldCountries";
        const settings = settingsJson(loaded.toJson());
        expect(settings.Region).toBe("WorldCountries");
        expect(settings).not.toHaveProperty("Regions");
    });
});
