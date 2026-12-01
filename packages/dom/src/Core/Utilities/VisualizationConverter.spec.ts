import { describe, expect, it } from "vitest";
import { AggregationType, ColumnChartVisualization, DataSource, DataSourceItem, DateField, DateFormatting, GridVisualization, IVisualization, NumberDataField, NumberField, NumberFormatting, RdashDocument, TextField } from "../../index";
import { TabularDataDefinition } from "../../Visualizations/DataDefinitions/TabularDataDefinition";

const dataSource = new DataSource("Orders");

const gridJson = (visualization: IVisualization | null): any => {
    const document = new RdashDocument("Grid");
    document.dataSources = [dataSource];
    document.visualizations.push(visualization!);
    return (document.toJson() as any).Widgets[0];
};

const columnVisibility = (visualization: IVisualization | null) =>
    gridJson(visualization).VisualizationDataSpec.Columns.map((column: any) => [column.FieldName, column.IsHidden]);

const salesChart = (...values: NumberDataField[]) => {
    const data = new DataSourceItem("Orders", dataSource);
    data.fields = [new TextField("Region"), new NumberField("Sales"), new NumberField("Cost")];
    return new ColumnChartVisualization("Sales", data).setLabel("Region").setValues(...values);
};

const value = (fieldName: string, isHidden: boolean, aggregationType: AggregationType = AggregationType.Sum) => {
    const dataField = new NumberDataField(fieldName);
    dataField.isHidden = isHidden;
    dataField.aggregationType = aggregationType;
    return dataField;
};

const hidden = (fieldName: string, aggregationType?: AggregationType) => value(fieldName, true, aggregationType);

describe("grid conversion of the chart's field formats", () => {
    it("keeps the chart's field formats when the data source item has its own fields", () => {
        const data = new DataSourceItem("Orders", dataSource);
        data.fields = [new DateField("Date"), new NumberField("Sales")];
        const chart = new ColumnChartVisualization("Sales", data).setLabel("Date").setValue("Sales");
        const [date, sales] = (chart.dataDefinition as TabularDataDefinition).fields as [DateField, NumberField];
        date.formatting = new DateFormatting("dd-MMM-yyyy");
        date.formatting.locale = "de-DE";
        sales.formatting = new NumberFormatting();
        sales.formatting.decimalDigits = 4;

        const fields = gridJson(GridVisualization.from(chart)).DataSpec.Fields;

        expect(fields[0].Formatting).toMatchObject({ DateFormat: "dd-MMM-yyyy", Locale: "de-DE" });
        expect(fields[1].Formatting).toMatchObject({ DecimalDigits: 4 });
        expect((data.fields[0] as DateField).formatting).toBeUndefined();
    });
});

describe("grid conversion of values hidden in the chart", () => {
    it("hides the column of a value hidden in the chart", () => {
        const grid = GridVisualization.from(salesChart(new NumberDataField("Sales"), hidden("Cost")));
        expect(columnVisibility(grid)).toEqual([["Region", false], ["Sales", false], ["Cost", true]]);
    });

    it("hides the column when every value on its field is hidden", () => {
        const grid = GridVisualization.from(salesChart(hidden("Sales"), hidden("Sales", AggregationType.Avg)));
        expect(columnVisibility(grid)).toEqual([["Region", false], ["Sales", true]]);
    });

    it.each([["hidden first", [true, false]], ["visible first", [false, true]]])("shows the column of a field the chart shows in another value (%s)", (_, hiddenValues) => {
        const values = hiddenValues.map((isHidden, index) => value("Sales", isHidden, index === 0 ? AggregationType.Sum : AggregationType.Avg));
        expect(columnVisibility(GridVisualization.from(salesChart(...values)))).toEqual([["Region", false], ["Sales", false]]);
    });

    it("shows every column when the grid includes all fields", () => {
        const grid = GridVisualization.from(salesChart(new NumberDataField("Sales"), hidden("Cost")), { includeAllFields: true });
        expect(columnVisibility(grid)).toEqual([["Region", false], ["Sales", false], ["Cost", false]]);
    });
});
