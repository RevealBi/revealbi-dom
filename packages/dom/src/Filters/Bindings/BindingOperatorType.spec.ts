import { describe, expect, it } from "vitest";
import {
    BindingOperatorType, DashboardDataFilter, DashboardDateFilter, DataSourceItem, DateField, DateFilterRule, GridVisualization, RdashDocument,
    TextField
} from "../../index";

const orders = () => {
    const item = new DataSourceItem("Orders");
    item.fields = [new TextField("Region"), new DateField("OrderDate")];
    return item;
};

const document = () => {
    const item = orders();
    const date = new DashboardDateFilter("Order date", DateFilterRule.allTime);
    const region = new DashboardDataFilter("Region", item);
    const result = new RdashDocument("Orders");
    result.filters.push(date, region);
    result.visualizations.push(new GridVisualization("Orders", item).setColumns("Region").connectDashboardFilter(date, "OrderDate")
        .connectDashboardFilter(region));
    return result;
};

const operators = (json: any): unknown[] => json.Widgets[0].DataSpec.Bindings.Bindings.map((binding: any) => binding.Operator);

describe("filter binding operator", () => {
    it("writes the operator's name, as Reveal reads it", () => {
        expect(operators(document().toJson())).toEqual(["Between", "Equals"]);
    });

    it("loads and saves an operator name as read", () => {
        const json = document().toJsonString();
        const loaded = RdashDocument.loadFromJson(json);

        expect(loaded.visualizations[0].dataDefinition.bindings?.bindings.map(binding => binding.operator))
            .toEqual([BindingOperatorType.Between, BindingOperatorType.Equals]);
        expect(loaded.toJsonString()).toBe(json);
    });

    it("reads the numeric operator older versions wrote as its name", () => {
        const json: any = document().toJson();
        const bindings = json.Widgets[0].DataSpec.Bindings.Bindings;
        bindings[0].Operator = 2;
        bindings[1].Operator = 1;
        bindings.push({ ...bindings[1], Operator: 0 });
        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));

        expect(loaded.visualizations[0].dataDefinition.bindings?.bindings.map(binding => binding.operator))
            .toEqual([BindingOperatorType.Between, BindingOperatorType.Contains, BindingOperatorType.Equals]);
        expect(operators(loaded.toJson())).toEqual(["Between", "Contains", "Equals"]);
    });
});
