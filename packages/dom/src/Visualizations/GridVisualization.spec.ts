import { describe, expect, it } from "vitest";
import {
    DataSource,
    DataSourceItem,
    GridColumnPinPosition,
    GridSummaryType,
    GridVisualization,
    NumberField,
    RdashDocument,
    SortingType,
    TextField
} from "../index";

function salesGrid(): GridVisualization {
    const item = new DataSourceItem("Sales", new DataSource());
    const region = new TextField("region_code");
    region.fieldLabel = "Sales Region";
    item.fields = [region, new TextField("Country"), new NumberField("Amount")];
    return new GridVisualization("Sales", item).setColumns("region_code", "Country", "Amount");
}

function savedGrid(grid: GridVisualization): any {
    const document = new RdashDocument("Sales");
    document.visualizations.push(grid);
    return JSON.parse(document.toJsonString()).Widgets[0];
}

describe("GridVisualization grid settings by field name", () => {
    it("groups by a field's caption, as Reveal names a grouped column", () => {
        const grid = salesGrid().groupBy("region_code").groupBy("Country", SortingType.Desc);

        expect(savedGrid(grid).VisualizationSettings.GroupedColumns).toEqual([
            { ColumnName: "Sales Region", SortDirection: "Asc" },
            { ColumnName: "Country", SortDirection: "Desc" }
        ]);
    });

    it("names a column by its user caption first, as Reveal does", () => {
        const json = JSON.parse(new RdashDocument("Sales").toJsonString());
        const widget = savedGrid(salesGrid());
        widget.DataSpec.Fields.find((field: any) => field.FieldName === "region_code").UserCaption = "My Region";
        json.Widgets = [widget];
        const grid = RdashDocument.loadFromJson(JSON.stringify(json)).visualizations[0] as GridVisualization;

        grid.groupBy("region_code");

        expect(grid.settings.groupedColumns.map(group => group.columnName)).toEqual(["My Region"]);
    });

    it("names a column by its field name when its label is blank", () => {
        const country = new TextField("Country");
        country.fieldLabel = "  ";
        const item = new DataSourceItem("Sales", new DataSource());
        item.fields = [country];

        const grid = new GridVisualization("Sales", item).setColumns("Country").groupBy("Country");

        expect(grid.settings.groupedColumns.map(group => group.columnName)).toEqual(["Country"]);
    });

    it("replaces a field's grouping when it is grouped again", () => {
        const grid = salesGrid().groupBy("region_code").groupBy("Country").groupBy("region_code", SortingType.Desc);

        expect(savedGrid(grid).VisualizationSettings.GroupedColumns).toEqual([
            { ColumnName: "Country", SortDirection: "Asc" },
            { ColumnName: "Sales Region", SortDirection: "Desc" }
        ]);
    });

    it("keeps a grouped and sorted field's directions the same, as Reveal groups it in its sort's direction", () => {
        const sortedThenGrouped = savedGrid(salesGrid().sortBy("region_code").groupBy("region_code", SortingType.Desc));
        const groupedThenSorted = savedGrid(salesGrid().groupBy("region_code", SortingType.Desc).sortBy("region_code"));

        expect(sortedThenGrouped.DataSpec.Fields[0].Sorting).toBe("Desc");
        expect(sortedThenGrouped.VisualizationSettings.SortedColumns).toEqual([{ ColumnName: "region_code", SortDirection: "Desc" }]);
        expect(sortedThenGrouped.VisualizationSettings.GroupedColumns).toEqual([{ ColumnName: "Sales Region", SortDirection: "Desc" }]);
        expect(groupedThenSorted.DataSpec.Fields[0].Sorting).toBe("Asc");
        expect(groupedThenSorted.VisualizationSettings.GroupedColumns).toEqual([{ ColumnName: "Sales Region", SortDirection: "Asc" }]);
    });

    it("keeps a sorted field's place among the sorts when grouping it", () => {
        const saved = savedGrid(salesGrid().sortBy("region_code").sortBy("Amount").groupBy("region_code", SortingType.Desc));

        expect(saved.VisualizationSettings.SortedColumns).toEqual([
            { ColumnName: "region_code", SortDirection: "Desc" },
            { ColumnName: "Amount", SortDirection: "Asc" }
        ]);
    });

    it("leaves the other direction alone when grouping or sorting a field with SortingType.None", () => {
        const groupedWithNone = savedGrid(salesGrid().sortBy("region_code", SortingType.Desc).groupBy("region_code", SortingType.None));
        const sortRemoved = savedGrid(salesGrid().sortBy("region_code").groupBy("region_code", SortingType.Desc).sortBy("region_code", SortingType.None));

        expect(groupedWithNone.DataSpec.Fields[0].Sorting).toBe("Desc");
        expect(groupedWithNone.VisualizationSettings.SortedColumns).toEqual([{ ColumnName: "region_code", SortDirection: "Desc" }]);
        expect(sortRemoved.DataSpec.Fields[0].Sorting).toBe("None");
        expect(sortRemoved.VisualizationSettings.GroupedColumns).toEqual([{ ColumnName: "Sales Region", SortDirection: "Desc" }]);
    });

    it("leaves an unsorted field unsorted when grouping it, so the group's direction applies", () => {
        const saved = savedGrid(salesGrid().groupBy("region_code", SortingType.Desc));

        expect(saved.DataSpec.Fields[0].Sorting).toBe("None");
        expect(saved.VisualizationSettings.SortedColumns).toEqual([]);
    });

    it("summarizes several fields by their captions", () => {
        const grid = salesGrid().summarize("Amount").summarize("region_code", GridSummaryType.Count);

        expect(savedGrid(grid).VisualizationSettings.SummarizedColumns).toEqual([
            { ColumnName: "Amount", Operand: "Sum" },
            { ColumnName: "Sales Region", Operand: "Count" }
        ]);
    });

    it("adds a field's summary once, keeping its other summaries", () => {
        const grid = salesGrid().summarize("Amount").summarize("Amount", GridSummaryType.Average).summarize("Amount");

        expect(savedGrid(grid).VisualizationSettings.SummarizedColumns).toEqual([
            { ColumnName: "Amount", Operand: "Sum" },
            { ColumnName: "Amount", Operand: "Average" }
        ]);
    });

    it("configures a column's settings by its caption, creating them once", () => {
        const grid = salesGrid()
            .configureColumn("region_code", column => column.pinPosition = GridColumnPinPosition.Left)
            .configureColumn("region_code", column => column.width = 120);

        const columns = savedGrid(grid).VisualizationSettings.VisualizationColumns;
        expect(columns).toHaveLength(1);
        expect(columns[0]).toMatchObject({ ColumnName: "Sales Region", Pinning: "Left", Width: 120 });
    });

    it("sorts by setting the field's sorting, which Reveal sorts the grid by, and orders the sorts by field name", () => {
        const grid = salesGrid().sortBy("Amount", SortingType.Desc).sortBy("region_code");

        const saved = savedGrid(grid);
        const sorting = Object.fromEntries(saved.DataSpec.Fields.map((field: any) => [field.FieldName, field.Sorting]));
        expect(sorting).toEqual({ region_code: "Asc", Country: "None", Amount: "Desc" });
        expect(saved.VisualizationSettings.SortedColumns).toEqual([
            { ColumnName: "Amount", SortDirection: "Desc" },
            { ColumnName: "region_code", SortDirection: "Asc" }
        ]);
    });

    it("replaces a field's sort, and removes it with SortingType.None", () => {
        const grid = salesGrid().sortBy("Amount").sortBy("Country").sortBy("Amount", SortingType.Desc).sortBy("Country", SortingType.None);

        const saved = savedGrid(grid);
        expect(saved.DataSpec.Fields.find((field: any) => field.FieldName === "Country").Sorting).toBe("None");
        expect(saved.VisualizationSettings.SortedColumns).toEqual([{ ColumnName: "Amount", SortDirection: "Desc" }]);
    });

    it("moves a field sorted again after the other sorts", () => {
        const grid = salesGrid().sortBy("Amount").sortBy("Country").sortBy("Amount", SortingType.Desc);

        expect(savedGrid(grid).VisualizationSettings.SortedColumns).toEqual([
            { ColumnName: "Country", SortDirection: "Asc" },
            { ColumnName: "Amount", SortDirection: "Desc" }
        ]);
    });

    it("refuses to sort by a field the grid's data doesn't have, which Reveal would ignore", () => {
        expect(() => salesGrid().sortBy("Missing")).toThrow(/"Missing"/);
    });

    it("loads a grid built this way with the same settings", () => {
        const grid = salesGrid().groupBy("region_code").summarize("Amount").sortBy("Amount", SortingType.Desc);
        const document = new RdashDocument("Sales");
        document.visualizations.push(grid);

        const loaded = RdashDocument.loadFromJson(document.toJsonString()).visualizations[0] as GridVisualization;

        expect(loaded.settings.groupedColumns.map(group => group.columnName)).toEqual(["Sales Region"]);
        expect(loaded.settings.summarizedColumns.map(summary => summary.columnName)).toEqual(["Amount"]);
        expect(loaded.settings.sortedColumns.map(sort => sort.columnName)).toEqual(["Amount"]);
    });
});
