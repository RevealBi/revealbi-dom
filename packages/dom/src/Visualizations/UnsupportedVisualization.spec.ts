import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RdashDocument, TextBoxVisualization, UnsupportedVisualization } from "../index";

// An old map visualization, which the library doesn't model.
const oldMap = () => ({
    Id: "old-map",
    Title: "Sales by Region",
    IsTitleVisible: true,
    ColumnSpan: 30,
    RowSpan: 20,
    VisualizationSettings: { _type: "MapVisualizationSettingsType", VisualizationType: "MAP", MapId: "USA", Layers: [{ Id: 7 }] },
    DataSpec: { _type: "TabularDataSpecType", DataSourceItem: { _type: "DataSourceItemType", Id: "sales", DataSourceId: "ds" }, Fields: [] },
});

// A chart whose data the library can't read: an unknown data spec type.
const unknownDataSpec = () => ({
    Id: "unknown-spec",
    Title: "Logo",
    IsTitleVisible: false,
    ColumnSpan: 10,
    RowSpan: 10,
    VisualizationSettings: { _type: "ChartVisualizationSettingsType", ChartType: "Column" },
    DataSpec: { _type: "SomeFutureDataSpecType", Path: "logo.png" },
});

const dashboard = () => {
    const document = new RdashDocument("Sales");
    document.visualizations.push(new TextBoxVisualization("Notes"));
    const json = document.toJson() as Record<string, any>;
    json["Widgets"] = [oldMap(), json["Widgets"][0], unknownDataSpec()];
    return json;
};

describe("a visualization the library can't read", () => {
    beforeEach(() => { vi.spyOn(console, "warn").mockImplementation(() => undefined); });
    afterEach(() => { vi.restoreAllMocks(); });

    it("doesn't stop the rest of the dashboard from loading", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard()));

        expect(document.title).toBe("Sales");
        expect(document.visualizations.map(visualization => visualization.title)).toEqual(["Sales by Region", "Notes", "Logo"]);
        expect(document.visualizations[1]).toBeInstanceOf(TextBoxVisualization);
    });

    it("is saved as it was read, in its place", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard()));

        const widgets = (document.toJson() as Record<string, any>)["Widgets"];
        expect(widgets[0]).toEqual(oldMap());
        expect(widgets[1]["Title"]).toBe("Notes");
        expect(widgets[2]).toEqual(unknownDataSpec());
    });

    it("keeps keys named like Object members when loaded and saved", () => {
        // Written as text: in an object literal, __proto__ would set the prototype instead of adding a key.
        const extra = '{"constructor":"metadata","hasOwnProperty":false,"__proto__":{"Color":"red"}}';
        const map = JSON.stringify(oldMap()).replace('"MapId":"USA"', `"MapId":"USA","Extra":${extra}`);
        const json = JSON.stringify(dashboard()).replace(JSON.stringify(oldMap()), map);

        const document = RdashDocument.loadFromJson(json);

        expect(document.visualizations[0]).toBeInstanceOf(UnsupportedVisualization);
        const widgets = (document.toJson() as Record<string, any>)["Widgets"];
        expect(JSON.stringify(widgets[0])).toBe(map);
    });

    it("says why the library can't read it", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard()));

        const [map, , chart] = document.visualizations;
        expect(map).toBeInstanceOf(UnsupportedVisualization);
        expect((map as UnsupportedVisualization).reason).toContain("MapVisualizationSettingsType");
        expect(chart).toBeInstanceOf(UnsupportedVisualization);
        expect((chart as UnsupportedVisualization).reason).toContain("SomeFutureDataSpecType");
    });

    it("can be moved, resized and renamed", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard()));
        const map = document.visualizations[0] as UnsupportedVisualization;
        map.id = "regions";
        map.title = "Regions";
        map.description = "Sales by region";
        map.backgroundColor = "#FFEEDD";
        map.isTitleVisible = false;
        map.columnSpan = 60;
        map.rowSpan = 40;
        document.visualizations.reverse();

        const widgets = (document.toJson() as Record<string, any>)["Widgets"];
        expect(widgets[2]).toEqual({
            ...oldMap(), Id: "regions", Title: "Regions", Description: "Sales by region", CustomBackgroundColor: "#FFEEDD",
            IsTitleVisible: false, ColumnSpan: 60, RowSpan: 40,
        });
    });

    it("is left out of an import, with a warning that names it", () => {
        const source = RdashDocument.loadFromJson(JSON.stringify(dashboard()));
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const target = new RdashDocument("Target");

        target.import(source);

        expect(target.visualizations.map(visualization => visualization.title)).toEqual(["Notes"]);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining("Sales by Region"));
        expect(warn).toHaveBeenCalledWith(expect.stringContaining("Logo"));
    });

    it("logs a warning per visualization when loaded, naming it and giving the reason", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

        RdashDocument.loadFromJson(JSON.stringify(dashboard()));

        expect(warn).toHaveBeenCalledTimes(2);
        expect(warn).toHaveBeenCalledWith(expect.stringMatching(/"Sales by Region" \(old-map\).*MapVisualizationSettingsType/));
        expect(warn).toHaveBeenCalledWith(expect.stringMatching(/"Logo" \(unknown-spec\).*SomeFutureDataSpecType/));
    });

    it("says when it has no VisualizationSettings", () => {
        const json = dashboard();
        json["Widgets"] = [{ Id: "sparkline", Title: "No settings" }, { Id: "no-type", VisualizationSettings: {} }];

        const [noSettings, noType] = RdashDocument.loadFromJson(JSON.stringify(json)).visualizations as UnsupportedVisualization[];

        expect(noSettings.reason).toBe("Visualization has no VisualizationSettings.");
        expect(noType.reason).toBe("Visualization has no VisualizationSettings._type.");
    });

    it("isn't made from a widget that isn't an object", () => {
        const json = dashboard();
        json["Widgets"] = [null];

        expect(() => RdashDocument.loadFromJson(JSON.stringify(json))).toThrow();
    });

    it("reads a missing title visibility as shown and missing spans as 0", () => {
        const json = dashboard();
        json["Widgets"] = [{ Id: "bare", VisualizationSettings: { _type: "SomeFutureVisualizationSettingsType" } }];

        const visualization = RdashDocument.loadFromJson(JSON.stringify(json)).visualizations[0] as UnsupportedVisualization;

        expect(visualization.isTitleVisible).toBe(true);
        expect(visualization.columnSpan).toBe(0);
        expect(visualization.rowSpan).toBe(0);
        expect(visualization.title).toBeUndefined();
        expect(visualization.dataDefinition).toBeUndefined();
    });

    it("leaves out a title or description set to null", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard()));
        const map = document.visualizations[0] as UnsupportedVisualization;
        map.description = "Sales by region";

        map.title = null as unknown as string;
        map.description = undefined;

        const widget = (document.toJson() as Record<string, any>)["Widgets"][0];
        expect(widget).not.toHaveProperty("Title");
        expect(widget).not.toHaveProperty("Description");
    });

    it("isn't completed by the writer for the current format", () => {
        const dateTimeField = () => ({ FieldName: "Date", FieldType: "DateTime", Filter: { _type: "DateTimeFilterType", DateFiscalYearStartMonth: 4 } });
        const legacySpec = () => ({ Id: "legacy", Title: "Legacy", VisualizationSettings: { _type: "SomeFutureVisualizationSettingsType" },
            DataSpec: { _type: "TabularDataSpecType", Fields: [dateTimeField()] },
            VisualizationDataSpec: { _type: "SomeFutureVisualizationDataSpecType", FormatVersion: 0,
                Rows: [{ SummarizationField: { _type: "SummarizationDateFieldType", FieldName: "Date", DateAggregationType: "Year" } }] } });
        const json = dashboard();
        json["Widgets"] = [legacySpec()];

        const document = RdashDocument.loadFromJson(JSON.stringify(json));

        expect(document.formatVersion).toBeGreaterThanOrEqual(7);
        expect((document.toJson() as Record<string, any>)["Widgets"][0]).toEqual(legacySpec());
    });
});
