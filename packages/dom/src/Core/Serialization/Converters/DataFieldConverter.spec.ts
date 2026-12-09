import { describe, expect, it } from "vitest";
import { BarChartVisualization, JsonConvert, RdashDocument } from "../../../index";
import { JsonProperty } from "../Decorators/JsonProperty";
import { dataFieldConverter } from "./DataFieldConverter";

const dashboard = (rows: object[]) => ({
    Title: "Sales", FormatVersion: 9, ThemeName: "rvDashboardMountainTheme",
    DataSources: [{ _type: "DataSourceType", Id: "sql", Provider: "SQLSERVER", Description: "SQL", Properties: {} }],
    Widgets: [{
        _type: "WidgetType", Id: "chart", Title: "Chart",
        DataSpec: {
            _type: "TabularDataSpecType",
            DataSourceItem: { _type: "DataSourceItemType", Id: "orders", Title: "Orders", DataSourceId: "sql", HasTabularData: true, Properties: { Table: "Orders" } },
            Fields: [{ FieldName: "Region", FieldType: "String" }, { FieldName: "Sales", FieldType: "Number" }],
        },
        VisualizationSettings: { _type: "ChartVisualizationSettingsType", VisualizationType: "CHART", ChartType: "Bar" },
        VisualizationDataSpec: {
            _type: "CategoryVisualizationDataSpecType",
            Rows: rows,
            Values: [{ _type: "MeasureColumnSpecType", SummarizationField: { _type: "SummarizationValueFieldType", FieldName: "Sales", AggregationType: "Sum" } }],
        },
    }],
});

const regionRow = { _type: "DimensionColumnSpecType", SummarizationField: { _type: "SummarizationRegularFieldType", FieldName: "Region" } };
const unknownRow = { _type: "DimensionColumnSpecType", SummarizationField: { _type: "SummarizationFutureFieldType", FieldName: "Region" } };

class FieldList {
    @JsonProperty("Fields", { converter: dataFieldConverter })
    fields?: unknown[];
}

describe("summarization field of an unknown type", () => {
    it("loads the dashboard, skipping the field as Reveal does", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify(dashboard([unknownRow, regionRow])));

        const chart = document.visualizations[0] as BarChartVisualization;
        expect(chart).toBeInstanceOf(BarChartVisualization);
        expect(chart.labels).toHaveLength(2);
        expect(chart.labels[0].dataField).toBeUndefined();
        expect(chart.labels[1].dataField?.fieldName).toBe("Region");
        const saved: any = document.toJson();
        expect(saved.Widgets[0].VisualizationDataSpec.Rows[0]).toEqual({ _type: "DimensionColumnSpecType" });
        expect(saved.Widgets[0].VisualizationDataSpec.Rows[1].SummarizationField).toMatchObject({ FieldName: "Region" });
    });

    it("leaves an array item of an unknown type out", () => {
        const list = JsonConvert.deserializeObject({ Fields: [unknownRow.SummarizationField, regionRow.SummarizationField] }, FieldList);

        expect(list.fields).toHaveLength(1);
        expect((list.fields![0] as any).fieldName).toBe("Region");
    });
});
