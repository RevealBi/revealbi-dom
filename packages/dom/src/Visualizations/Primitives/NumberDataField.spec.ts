import { describe, expect, it } from "vitest";
import { ColumnChartVisualization, DataSourceItem, FilterType, NumberDataField, NumberField, NumberFilter, NumberRuleType, RdashDocument, TextField } from "../../index";

const topItems = (count: number) => {
    const filter = new NumberFilter();
    filter.filterType = FilterType.FilterByRule;
    filter.ruleType = NumberRuleType.TopItems;
    filter.value = count;
    return filter;
};

const revenueByProduct = (revenue: NumberDataField) => {
    const data = new DataSourceItem("Sales");
    data.fields = [new TextField("Product"), new NumberField("Revenue")];
    const document = new RdashDocument("Sales");
    document.visualizations = [new ColumnChartVisualization("Top products", data).setLabel("Product").setValues(revenue)];
    return document;
};

describe("NumberDataField filter", () => {
    it("keeps the top categories by the aggregated value, not the top source rows", () => {
        const revenue = new NumberDataField("Revenue");
        revenue.filter = topItems(3);

        const widget: any = (revenueByProduct(revenue).toJson() as any).Widgets[0];

        expect(widget.VisualizationDataSpec.Values[0].SummarizationField.Filter).toMatchObject({ _type: "NumberFilterType", FilterType: "FilterByRule", RuleType: "TopItems", Value: 3 });
        expect(widget.DataSpec.Fields.find((field: any) => field.FieldName === "Revenue").Filter).toBeUndefined();
    });

    it("loads and saves the filter of a value", () => {
        const revenue = new NumberDataField("Revenue");
        revenue.filter = topItems(3);
        const json = JSON.stringify(revenueByProduct(revenue).toJson());

        const loaded = RdashDocument.loadFromJson(json);
        const value = (loaded.visualizations[0] as ColumnChartVisualization).values[0].dataField as NumberDataField;

        expect(value.filter?.filterType).toBe(FilterType.FilterByRule);
        expect(value.filter?.ruleType).toBe(NumberRuleType.TopItems);
        expect(value.filter?.value).toBe(3);
        expect(loaded.toJson()).toEqual(JSON.parse(json));
    });
});
