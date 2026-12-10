import { describe, expect, it } from "vitest";
import { DataSource, DataSourceItem, ImageVisualization, RdashDocument, TextBoxVisualization } from "../index";
import { ResourceDataDefinition } from "./DataDefinitions/ResourceDataDefinition";

describe("VisualizationBase data definition", () => {
    it("uses a resource data definition for an asset data source item", () => {
        const dataSourceItem = new DataSourceItem("Logo", new DataSource());
        dataSourceItem.hasTabularData = false;
        dataSourceItem.hasAsset = true;

        const visualization = new ImageVisualization("Logo", dataSourceItem);

        expect(visualization.dataDefinition).toBeInstanceOf(ResourceDataDefinition);
        expect(visualization.dataDefinition.dataSourceItem).toBe(dataSourceItem);
    });
});

describe("VisualizationBase size", () => {
    const load = (widget: (json: Record<string, any>) => void) => {
        const document = new RdashDocument("Sales");
        const notes = new TextBoxVisualization("Notes");
        notes.columnSpan = 60;
        notes.rowSpan = 30;
        document.visualizations.push(notes);
        const json = document.toJson() as Record<string, any>;
        widget(json["Widgets"][0]);
        return RdashDocument.loadFromJson(JSON.stringify(json)).visualizations[0];
    };

    it("is 10 columns by 20 rows for a new visualization", () => {
        const visualization = new TextBoxVisualization("Notes");

        expect(visualization.columnSpan).toBe(10);
        expect(visualization.rowSpan).toBe(20);
    });

    it("loads a missing ColumnSpan or RowSpan as 0, as Reveal does", () => {
        expect(load(widget => { delete widget["ColumnSpan"]; delete widget["RowSpan"]; })).toMatchObject({ columnSpan: 0, rowSpan: 0 });
        expect(load(widget => { delete widget["ColumnSpan"]; })).toMatchObject({ columnSpan: 0, rowSpan: 30 });
        expect(load(widget => { delete widget["RowSpan"]; })).toMatchObject({ columnSpan: 60, rowSpan: 0 });
    });

    it("keeps the size a dashboard has, including 0", () => {
        expect(load(() => undefined)).toMatchObject({ columnSpan: 60, rowSpan: 30 });
        expect(load(widget => { widget["ColumnSpan"] = 0; widget["RowSpan"] = 0; })).toMatchObject({ columnSpan: 0, rowSpan: 0 });
    });
});
