import { describe, expect, it } from "vitest";
import {
    BubbleVisualization, ColumnChartVisualization, ComboChartVisualization, DataSourceItem, DoughnutChartVisualization, FunnelChartVisualization,
    IVisualization, LegendAlignment, LegendLocation, LineChartVisualization, PieChartVisualization, RadialVisualization, RdashDocument,
    ScatterVisualization, TextField, TimeSeriesVisualization
} from "../../index";

type VisualizationType = new (title: string, dataSourceItem: DataSourceItem) => IVisualization;

// The charts the Reveal editor shows the legend settings for.
const charts: [string, VisualizationType][] = [
    ["column", ColumnChartVisualization], ["line", LineChartVisualization], ["time series", TimeSeriesVisualization],
    ["combo", ComboChartVisualization], ["scatter", ScatterVisualization], ["bubble", BubbleVisualization], ["radial", RadialVisualization],
    ["pie", PieChartVisualization], ["doughnut", DoughnutChartVisualization], ["funnel", FunnelChartVisualization]
];

const chart = (type: VisualizationType) => {
    const data = new DataSourceItem("Data");
    data.fields = [new TextField("Category")];
    const document = new RdashDocument("Charts");
    document.visualizations = [new type("Chart", data)];
    return document;
};
const settingsJson = (json: any): any => json.Widgets[0].VisualizationSettings;

describe("chart legend position", () => {
    it.each(charts)("leaves the legend position of a %s chart out by default", (_, type) => {
        const settings = settingsJson(chart(type).toJson());
        expect(settings).not.toHaveProperty("LegendLocation");
        expect(settings).not.toHaveProperty("LegendHorizontalAlignment");
    });

    it.each(charts)("writes and loads the legend position of a %s chart", (_, type) => {
        const document = chart(type);
        const settings = (document.visualizations[0] as any).settings;
        settings.legendLocation = LegendLocation.Bottom;
        settings.legendAlignment = LegendAlignment.Center;
        const json = document.toJsonString();
        expect(settingsJson(JSON.parse(json))).toMatchObject({ LegendLocation: "Bottom", LegendHorizontalAlignment: "Center" });
        const loaded = (RdashDocument.loadFromJson(json).visualizations[0] as any).settings;
        expect(loaded.legendLocation).toBe(LegendLocation.Bottom);
        expect(loaded.legendAlignment).toBe(LegendAlignment.Center);
    });

    it.each(charts)("keeps the legend position the editor set on a %s chart", (_, type) => {
        const json: any = chart(type).toJson();
        Object.assign(settingsJson(json), { LegendLocation: "Bottom", LegendHorizontalAlignment: "Right" });
        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();
        expect(settingsJson(saved)).toMatchObject({ LegendLocation: "Bottom", LegendHorizontalAlignment: "Right" });
    });
});
