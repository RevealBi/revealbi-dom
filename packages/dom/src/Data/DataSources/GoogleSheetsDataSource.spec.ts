import { describe, expect, it } from "vitest";
import { GoogleSheetsDataSource, GoogleSheetsDataSourceItem, GridVisualization, RdashDocument, TextField } from "../../index";

const document = (): RdashDocument => {
    const item = new GoogleSheetsDataSourceItem("Sales", "sheet-id");
    item.fields = [new TextField("Region")];
    const document = new RdashDocument("Sales");
    document.visualizations.push(new GridVisualization("Sales", item).setColumns("Region"));
    return document;
};

describe("Google Sheets data source", () => {
    it("writes Reveal's well-known id __GSheet", () => {
        const json = document().toJson() as any;

        expect(json.Widgets[0].DataSpec.DataSourceItem.DataSourceId).toBe("__GSheet");
        expect(json.DataSources.map((dataSource: any) => dataSource.Id)).toContain("__GSheet");
    });

    it("keeps the id a loaded dashboard was saved with", () => {
        const json = document().toJsonString().replace(/"__GSheet"/g, '"sheets-ds"');

        const loaded = RdashDocument.loadFromJson(json);

        expect(loaded.dataSources.filter(dataSource => dataSource instanceof GoogleSheetsDataSource).map(dataSource => dataSource.id)).toEqual(["sheets-ds"]);
        expect(loaded.toJsonString()).toBe(json);
    });
});
