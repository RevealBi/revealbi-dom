import { describe, expect, it } from "vitest";
import { AggregationType, ColumnChartVisualization, DataSource, DataSourceItem, DateField, DateFormatting, GridVisualization, IVisualization, NumberDataField, NumberField, NumberFormatting, NumberFormattingType, RdashDocument, TextField } from "../../index";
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

const hidden = (fieldName: string) => {
    const dataField = new NumberDataField(fieldName);
    dataField.isHidden = true;
    dataField.aggregationType = AggregationType.Sum;
    return dataField;
};

const calculated = (fieldName: string, expression: string) => {
    const dataField = new NumberDataField(fieldName);
    dataField.isCalculated = true;
    dataField.expression = expression;
    return dataField;
};

// The "Average Months Tenant Stays" chart of Reveal's Market Rents.rdash as Reveal's editor saved it, trimmed:
// two hidden values that feed a visible post-calculated value.
const marketRentsJson = {
    Title: "Market Rents",
    FormatVersion: 6,
    DataSources: [{ _type: "DataSourceType", Id: "docker_db", Provider: "SQLITE", Description: "Docker DB", Properties: {} }],
    Widgets: [{
        _type: "WidgetType",
        Id: "29c37ac4-3db4-426f-2c22-f1aecc026dd2",
        Title: "Average Months Tenant Stays",
        DataSpec: {
            _type: "TabularDataSpecType",
            DataSourceItem: { _type: "DataSourceItemType", Id: "docker_db_Market Rent Analysis", Title: "Market Rent Analysis", DataSourceId: "docker_db", HasTabularData: true, Properties: { Table: "Market Rent Analysis" } },
            Fields: [
                { FieldName: "date", FieldType: "Date", IsHidden: true },
                { FieldName: "Lease Rent Amount", FieldType: "Number", IsHidden: true, Formatting: { _type: "NumberFormattingSpecType", FormatType: "Number", DecimalDigits: 2 } },
                { FieldName: "Market Rent Amount", FieldType: "Number", IsHidden: true },
            ],
        },
        VisualizationSettings: { _type: "ChartVisualizationSettingsType", VisualizationType: "CHART", ChartType: "Line" },
        VisualizationDataSpec: {
            _type: "CategoryVisualizationDataSpecType",
            FormatVersion: 1,
            Rows: [{ _type: "DimensionColumnSpecType", SummarizationField: { _type: "SummarizationDateFieldType", FieldName: "date", DateAggregationType: "Month" } }],
            Values: [
                { _type: "MeasureColumnSpecType", SummarizationField: { _type: "SummarizationValueFieldType", FieldName: "Market Rent Amount", IsHidden: true, AggregationType: "Avg", IsCalculated: false,
                    Formatting: { _type: "NumberFormattingSpecType", FormatType: "Currency", DecimalDigits: 2, ShowGroupingSeparator: true } } },
                { _type: "MeasureColumnSpecType", SummarizationField: { _type: "SummarizationValueFieldType", FieldName: "Lease Rent Amount", IsHidden: true, AggregationType: "Avg", IsCalculated: false,
                    Formatting: { _type: "NumberFormattingSpecType", FormatType: "Number", DecimalDigits: 0 },
                    ConditionalFormatting: { Minimum: { ValueType: "LowestValue" }, Maximum: { ValueType: "HighestValue" }, Bands: [{ _type: "ConditionalFormattingBandType", Type: "NumberValue", Color: "Green", Value: 80, Shape: "Circle" }] } } },
                { _type: "MeasureColumnSpecType", SummarizationField: { _type: "SummarizationValueFieldType", FieldName: "Gain/Loss", IsHidden: false, AggregationType: "Sum", IsCalculated: true,
                    Expression: "[Avg of Lease Rent Amount]-[Avg of Market Rent Amount]",
                    Formatting: { _type: "NumberFormattingSpecType", FormatType: "Number", DecimalDigits: 0 } } },
            ],
        },
    }],
};

describe("grid conversion of the chart's formats", () => {
    it("keeps the chart's field formats when the data source item has its own fields", () => {
        const data = new DataSourceItem("Orders", dataSource);
        data.fields = [new DateField("Date"), new NumberField("Sales")];
        const chart = new ColumnChartVisualization("Sales", data).setLabel("Date");
        const [date] = (chart.dataDefinition as TabularDataDefinition).fields as [DateField];
        date.formatting = new DateFormatting("dd-MMM-yyyy");
        date.formatting.locale = "de-DE";

        const fields = gridJson(GridVisualization.from(chart)).DataSpec.Fields;

        expect(fields[0].Formatting).toMatchObject({ DateFormat: "dd-MMM-yyyy", Locale: "de-DE" });
        expect((data.fields[0] as DateField).formatting).toBeUndefined();
    });

    it("gives a value's column the value's own formatting", () => {
        const sales = new NumberDataField("Sales");
        sales.formatting.formatType = NumberFormattingType.Currency;
        sales.formatting.decimalDigits = 4;
        const chart = salesChart(sales);
        const salesField = (chart.dataDefinition as TabularDataDefinition).fields[1] as NumberField;
        salesField.formatting = new NumberFormatting();
        salesField.formatting.decimalDigits = 1;

        const fields = gridJson(GridVisualization.from(chart)).DataSpec.Fields;

        expect(fields[1].Formatting).toMatchObject({ FormatType: "Currency", DecimalDigits: 4 });
        expect(salesField.formatting.decimalDigits).toBe(1);
    });
});

describe("grid conversion of hidden and calculated values", () => {
    it("shows the column of a value hidden in the chart", () => {
        const grid = GridVisualization.from(salesChart(new NumberDataField("Sales"), hidden("Cost")));
        expect(columnVisibility(grid)).toEqual([["Region", false], ["Sales", false], ["Cost", false]]);
    });

    it("skips a post-calculated value", () => {
        const grid = GridVisualization.from(salesChart(hidden("Sales"), hidden("Cost"), calculated("Margin", "[Sum of Sales]-[Sum of Cost]")));
        expect(columnVisibility(grid)).toEqual([["Region", false], ["Sales", false], ["Cost", false]]);
    });

    it("converts a chart saved by Reveal's editor whose hidden values feed a calculated value", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(marketRentsJson));
        document.visualizations.push(GridVisualization.from(document.visualizations[0])!);

        const grid = (document.toJson() as any).Widgets[1];

        expect(grid.VisualizationDataSpec.Columns.map((column: any) => [column.FieldName, column.IsHidden]))
            .toEqual([["date", false], ["Market Rent Amount", false], ["Lease Rent Amount", false]]);
        const fields = Object.fromEntries(grid.DataSpec.Fields.map((field: any) => [field.FieldName, field]));
        expect(fields["Market Rent Amount"].Formatting).toMatchObject({ FormatType: "Currency", DecimalDigits: 2, ShowGroupingSeparator: true });
        expect(fields["Lease Rent Amount"].Formatting).toMatchObject({ FormatType: "Number", DecimalDigits: 0 });
        expect(fields["Lease Rent Amount"].ConditionalFormatting).toMatchObject({ Bands: [{ Color: "Green", Value: 80 }] });
        expect(fields["Market Rent Amount"].ConditionalFormatting).toBeUndefined();
    });

    it("doesn't share the value's conditional formatting rules with the chart", () => {
        const json = JSON.parse(JSON.stringify(marketRentsJson));
        json.Widgets[0].VisualizationDataSpec.Values[1].SummarizationField.ConditionalFormatting.Definitions = [{ Operator: "GreaterThan", Value: 80, Color: "Green" }];
        const document = RdashDocument.loadFromJson(JSON.stringify(json));
        const grid = GridVisualization.from(document.visualizations[0])!;

        const gridField = (grid.dataDefinition as TabularDataDefinition).fields.find(field => field.fieldName === "Lease Rent Amount") as any;
        gridField.conditionalFormatting.Definitions[0].Color = "Red";

        const chart = (document.toJson() as any).Widgets[0];
        expect(chart.VisualizationDataSpec.Values[1].SummarizationField.ConditionalFormatting.Definitions[0].Color).toBe("Green");
    });

    it("shows every column when the grid includes all fields", () => {
        const grid = GridVisualization.from(salesChart(new NumberDataField("Sales"), hidden("Cost")), { includeAllFields: true });
        expect(columnVisibility(grid)).toEqual([["Region", false], ["Sales", false], ["Cost", false]]);
    });
});
