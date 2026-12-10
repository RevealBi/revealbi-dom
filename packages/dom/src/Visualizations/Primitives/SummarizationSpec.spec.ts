import { describe, expect, it } from "vitest";
import { DataSourceItem, DateDataField, GridVisualization, LargeNumberFormat, NumberDataField, NumberField, RdashDocument, SummarizationSpec, TextDataField, TextField } from "../../index";
import { TabularDataDefinition } from "../DataDefinitions/TabularDataDefinition";

const summarizationSpec = {
    HideGrandTotalRow: true,
    HideGrandTotalCol: true,
    AdHocFields: 2,
    Rows: [
        { _type: "SummarizationRegularFieldType", FieldName: "Product", DrillDownElements: [], ExpandedItems: [] },
    ],
    Columns: [
        { _type: "SummarizationDateFieldType", FieldName: "Date", DateAggregationType: "Year", DrillDownElements: [], ExpandedItems: [] },
    ],
    Values: [
        {
            _type: "SummarizationValueFieldType",
            FieldName: "Revenue",
            IsHidden: false,
            AggregationType: "Sum",
            Sorting: "Desc",
            IsCalculated: false,
            Formatting: {
                _type: "NumberFormattingSpecType",
                FormatType: "Number",
                DecimalDigits: 0,
                ShowGroupingSeparator: false,
                CurrencySymbol: "$",
                NegativeFormat: "MinusSign",
                MKFormat: "Auto",
                ShowDataLabelsInChart: true,
                OverrideDefaultSettings: false,
            },
        },
    ],
    AdHocExpandedElements: [{ Path: ["Bikes"] }],
};

const salesWithSummarizationSpec = () => {
    const data = new DataSourceItem("Sales");
    data.fields = [new TextField("Product"), new NumberField("Revenue")];
    const document = new RdashDocument("Sales");
    document.visualizations = [new GridVisualization("Sales", data).setColumns("Product", "Revenue")];
    const json: any = document.toJson();
    json.Widgets[0].DataSpec.SummarizationSpec = summarizationSpec;
    return JSON.stringify(json);
};

describe("SummarizationSpec", () => {
    it("loads a data spec's SummarizationSpec with its rows, columns and values", () => {
        const loaded = RdashDocument.loadFromJson(salesWithSummarizationSpec());
        const spec = (loaded.visualizations[0].dataDefinition as TabularDataDefinition).summarizationSpec!;

        expect(spec).toBeInstanceOf(SummarizationSpec);
        expect(spec.hideGrandTotalRow).toBe(true);
        expect(spec.hideGrandTotalCol).toBe(true);
        expect(spec.adHocFields).toBe(2);
        expect(spec.rows[0]).toBeInstanceOf(TextDataField);
        expect(spec.columns[0]).toBeInstanceOf(DateDataField);
        expect(spec.values[0]).toBeInstanceOf(NumberDataField);
        expect(spec.values[0].formatting.largeNumberFormat).toBe(LargeNumberFormat.Auto);
        expect(spec.adHocExpandedElements[0].path).toEqual(["Bikes"]);
    });

    it("keeps a data spec's SummarizationSpec on load and save", () => {
        const json = salesWithSummarizationSpec();

        const saved: any = RdashDocument.loadFromJson(json).toJson();

        expect(saved.Widgets[0].DataSpec.SummarizationSpec).toEqual(summarizationSpec);
        expect(saved).toEqual(JSON.parse(json));
    });

    it("saves a value of an unknown type with the value field's type, as Reveal does", () => {
        const json = JSON.parse(salesWithSummarizationSpec());
        json.Widgets[0].DataSpec.SummarizationSpec.Values[0]._type = "SummarizationFutureFieldType";

        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));
        const spec = (loaded.visualizations[0].dataDefinition as TabularDataDefinition).summarizationSpec!;
        const saved: any = loaded.toJson();

        expect(spec.values[0]).toBeInstanceOf(NumberDataField);
        expect(spec.values[0].fieldName).toBe("Revenue");
        expect(saved.Widgets[0].DataSpec.SummarizationSpec.Values[0]).toEqual(summarizationSpec.Values[0]);
    });
});
