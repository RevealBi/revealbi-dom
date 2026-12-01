import { afterEach, describe, expect, it, vi } from "vitest";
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
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const target = new RdashDocument("Target");

        target.import(RdashDocument.loadFromJson(JSON.stringify(dashboard())));

        expect(target.visualizations.map(visualization => visualization.title)).toEqual(["Notes"]);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining("Sales by Region"));
        expect(warn).toHaveBeenCalledWith(expect.stringContaining("Logo"));
    });
});
