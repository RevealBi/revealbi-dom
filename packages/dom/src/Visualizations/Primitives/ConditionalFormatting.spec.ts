import { describe, expect, it } from "vitest";
import { ConditionalFormatting, DataSource, JsonConvert, NumberDataField, NumberField, PivotVisualization, RdashDocument, RestDataSourceItem, TextField } from "../../index";

const wire = (value: object): any => JsonConvert.serializeObject(value);

// As the Reveal editor writes them (from Reveal's conditional formatting test dashboards).
const editorFormatting = (ruleInputType: string, definitions: object[]) => ({
    Minimum: { ValueType: "LowestValue" }, Maximum: { ValueType: "HighestValue" }, RuleInputType: ruleInputType, FormattingStyle: "Rules", Definitions: definitions
});
const style = { ForegroundColor: "#ff000000", IconColor: "#81c783", Icon: "None", Bold: false, Italic: false, Strikethrough: false };
const numberRule = (rule: object) => ({ _type: "ConditionalFormattingNumberRuleDefinitionType", ...style, LegacyBandColorType: "None", ...rule });
const textRule = (rule: object) => ({ _type: "ConditionalFormattingStringRuleDefinitionType", ...style, ...rule });
const dateRule = (rule: object) => ({ _type: "ConditionalFormattingDateRuleDefinitionType", ...style, IncludeToday: true, ...rule });

const editorFields = [
    { FieldName: "Spend", FieldType: "Number", IsCalculated: false, ConditionalFormatting: editorFormatting("NumberValue", [
        numberRule({ BackgroundColor: "#ffff8a65", ComparisonFieldName: "Average Spend", ComparisonOperator: "GreaterThan", Value: 0 }),
        numberRule({ Icon: "Circle", ComparisonOperator: "Between", Value: 150000, ValueTo: 200000 })]) },
    { FieldName: "Score", FieldType: "Number", IsCalculated: false, ConditionalFormatting: editorFormatting("Percentage", [
        numberRule({ Italic: true, ComparisonOperator: "GreaterThan", Value: 50 }),
        numberRule({ Bold: true, ComparisonOperator: "GreaterThan", Value: 80 }),
        numberRule({ Strikethrough: true, ComparisonOperator: "LessThan", Value: 50 })]) },
    { FieldName: "Budget", FieldType: "Number", IsCalculated: false, ConditionalFormatting: editorFormatting("NumberValue", []) },
    { FieldName: "Region", FieldType: "String", IsCalculated: false, ConditionalFormatting: editorFormatting("String", [
        textRule({ Icon: "Circle", ComparisonOperator: "Equals", Value: "EMEA" })]) },
    { FieldName: "OrderedOn", FieldType: "Date", IsCalculated: false, ConditionalFormatting: editorFormatting("Date", [
        dateRule({ Icon: "Circle", RuleType: "CustomRange", CustomDateRange: { From: { _type: "date", value: "2019-01-15T00:00:00Z" }, To: { _type: "date", value: "2019-01-19T00:00:00Z" } } })]) }
];

const gridDashboard = (fields: object[]) => ({
    Title: "Grid", FormatVersion: 9, ThemeName: "rvDashboardAuroraTheme", UseAutoLayout: false,
    DataSources: [{ _type: "DataSourceType", Id: "sql", Provider: "SQLSERVER", Description: "SQL", Subtitle: "", Properties: {} }],
    Widgets: [{
        _type: "WidgetType", Id: "grid", Title: "Grid", RowSpan: 10, ColumnSpan: 10, IsTitleVisible: true,
        DataSpec: {
            _type: "TabularDataSpecType", IsTransposed: false, Expiration: 1440, Bindings: { Bindings: [] }, Fields: fields,
            DataSourceItem: { _type: "DataSourceItemType", Id: "orders", Title: "Orders", DataSourceId: "sql", HasTabularData: true, HasAsset: false, Properties: { Table: "Orders" }, Parameters: {} }
        },
        VisualizationDataSpec: { _type: "GridVisualizationDataSpecType", Columns: fields.map((field: any) => ({ _type: "TabularColumnSpecType", FieldName: field.FieldName })) },
        VisualizationSettings: { _type: "GridVisualizationSettingsType", VisualizationType: "GRID" }
    }]
});
const gridFormattings = (json: any) => json.Widgets[0].DataSpec.Fields.map((field: any) => field.ConditionalFormatting);

const pivot = () => {
    const item = new RestDataSourceItem("Orders", "https://example.com/orders.json", new DataSource("REST"));
    item.fields = [new TextField("Region"), new NumberField("Amount")];
    const document = new RdashDocument("Pivot");
    document.visualizations = [new PivotVisualization("Pivot", item).setRow("Region").setValue("Amount")];
    return document;
};
const pivotValue = (json: any): any => json.Widgets[0].VisualizationDataSpec.Values[0].SummarizationField;
const pivotRules = editorFormatting("NumberValue", [numberRule({ BackgroundColor: "#FF9CCC64", ForegroundColor: "#fff06292", ComparisonOperator: "GreaterThanOrEqual", Value: -35 })]);

describe("conditional formatting made in the Reveal editor", () => {
    it("keeps the rules of grid fields through load and save", () => {
        const saved: any = RdashDocument.loadFromJson(JSON.stringify(gridDashboard(editorFields))).toJson();
        expect(gridFormattings(saved)).toEqual(editorFields.map(field => field.ConditionalFormatting));
    });

    it("keeps the rules of grid fields when imported into another document", () => {
        const target = new RdashDocument("Target");
        target.import(RdashDocument.loadFromJson(JSON.stringify(gridDashboard(editorFields))));
        expect(gridFormattings(target.toJson())).toEqual(editorFields.map(field => field.ConditionalFormatting));
    });

    it("keeps the rules of a pivot value instead of writing the default bands", () => {
        const json: any = pivot().toJson();
        pivotValue(json).ConditionalFormatting = pivotRules;
        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();
        expect(pivotValue(saved).ConditionalFormatting).toEqual(pivotRules);
    });

    it("doesn't write bands when the bands of a formatting with rules are used", () => {
        const json: any = pivot().toJson();
        pivotValue(json).ConditionalFormatting = pivotRules;
        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));
        const formatting = ((loaded.visualizations[0] as PivotVisualization).values[0].dataField as NumberDataField).conditionalFormatting!;
        formatting.upperBand.value = 10;
        formatting.valueComparisonType = formatting.valueComparisonType;
        expect(pivotValue(loaded.toJson()).ConditionalFormatting).toEqual(pivotRules);
    });
});

describe("conditional formatting bands", () => {
    const defaultBands = [
        { _type: "ConditionalFormattingBandType", Color: "Green", Value: 80, Type: "Percentage", Shape: "None" },
        { _type: "ConditionalFormattingBandType", Color: "Yellow", Value: 50, Type: "Percentage", Shape: "None" },
        { _type: "ConditionalFormattingBandType", Color: "Red", Type: "Percentage", Shape: "None" }
    ];

    it("writes the bands of a formatting built in code, as before", () => {
        const formatting = new ConditionalFormatting();
        formatting.upperBand.value = 90;
        expect(wire(formatting)).toEqual({
            Bands: [{ ...defaultBands[0], Value: 90 }, defaultBands[1], defaultBands[2]],
            Minimum: { ValueType: "LowestValue" }, Maximum: { ValueType: "HighestValue" }
        });
    });

    it("keeps the bands of a formatting written with bands", () => {
        const json = { Bands: [{ ...defaultBands[0], Value: 90 }, defaultBands[1], defaultBands[2]],
            Minimum: { ValueType: "LowestValue" }, Maximum: { ValueType: "HighestValue" } };
        expect(wire(JsonConvert.deserializeObject(json, ConditionalFormatting))).toEqual(json);
    });

    it("leaves conditional formatting out of fields by default", () => {
        expect(wire(new NumberField("Amount"))).not.toHaveProperty("ConditionalFormatting");
    });
});
