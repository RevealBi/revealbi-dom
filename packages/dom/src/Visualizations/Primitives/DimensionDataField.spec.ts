import { describe, expect, it } from "vitest";
import { DataSource, DateDataField, DateField, DimensionDataField, NumberField, PivotVisualization, RdashDocument, RestDataSourceItem, TextDataField, TextField } from "../../index";

const pivot = (row: TextDataField | DateDataField) => {
    const item = new RestDataSourceItem("Orders", "https://example.com/orders.json", new DataSource("REST"));
    item.fields = [new TextField("Product"), new DateField("OrderedOn"), new NumberField("Amount")];
    const document = new RdashDocument("Pivot");
    document.visualizations = [new PivotVisualization("Pivot", item).setRow(row).setValue("Amount")];
    return document;
};

const firstRow = (document: RdashDocument): any => (document.toJson() as any).Widgets[0].VisualizationDataSpec.Rows[0].SummarizationField;

const rows: [string, () => TextDataField | DateDataField][] = [
    ["text", () => new TextDataField("Product")],
    ["date", () => new DateDataField("OrderedOn")],
];

describe.each(rows)("%s data field sort-by field", (_, createRow) => {
    it("writes the sort-by field as SortByField", () => {
        const row = createRow();
        row.sortByField = "OrderedOn";
        const json = firstRow(pivot(row));
        expect(json.SortByField).toBe("OrderedOn");
        expect(json).not.toHaveProperty("sortByField");
    });

    it("reads SortByField on load and keeps it on save", () => {
        const json = pivot(createRow()).toJson() as any;
        json.Widgets[0].VisualizationDataSpec.Rows[0].SummarizationField.SortByField = "OrderedOn";
        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));
        expect(((loaded.visualizations[0] as PivotVisualization).rows[0].dataField as DimensionDataField).sortByField).toBe("OrderedOn");
        expect(firstRow(loaded).SortByField).toBe("OrderedOn");
    });

    it("leaves SortByField out when it isn't set", () => {
        expect(firstRow(pivot(createRow()))).not.toHaveProperty("SortByField");
    });
});
