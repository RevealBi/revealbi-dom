import { describe, expect, it } from "vitest";
import {
    BubbleVisualization, CandleStickVisualization, CircularGaugeVisualization, ColumnChartVisualization, ComboChartVisualization, CustomVisualization,
    DataSource, DateAggregationType, DateDataField, DateField, DimensionColumn, KpiTargetVisualization, KpiTimeVisualization, LinearGaugeVisualization,
    NumberField, PieChartVisualization, PivotVisualization, RdashDocument, RestDataSourceItem, ScatterMapVisualization, ScatterVisualization, SparklineVisualization, TextField,
    TimeSeriesVisualization, TreeMapVisualization
} from "../index";

const ordersItem = () => {
    const item = new RestDataSourceItem("Orders", "https://example.com/orders.json", new DataSource("REST"));
    item.fields = [new TextField("region"), new DateField("order_date"), new NumberField("total")];
    return item;
};

const widgetSpec = (visualization: ColumnChartVisualization | PivotVisualization): any => {
    const document = new RdashDocument("Orders");
    document.visualizations = [visualization];
    return (document.toJson() as any).Widgets[0].VisualizationDataSpec;
};

const yearDimension = { _type: "SummarizationDateFieldType", FieldName: "order_date", DateAggregationType: "Year" };

describe("binding a field declared as a DateField by name", () => {
    it("writes a date dimension with the Year aggregation as a label", () => {
        const spec = widgetSpec(new ColumnChartVisualization("Orders", ordersItem()).setLabel("order_date").setValue("total"));
        expect(spec.Rows[0].SummarizationField).toMatchObject(yearDimension);
    });

    it("writes a date dimension as a category", () => {
        const spec = widgetSpec(new ColumnChartVisualization("Orders", ordersItem()).setCategory("order_date").setValue("total"));
        expect(spec.Category.SummarizationField).toMatchObject(yearDimension);
    });

    it("writes date dimensions as pivot rows and columns", () => {
        const spec = widgetSpec(new PivotVisualization("Orders", ordersItem()).setRow("order_date").setColumn("order_date").setValue("total"));
        expect(spec.Rows[0].SummarizationField).toMatchObject(yearDimension);
        expect(spec.Columns[0].SummarizationField).toMatchObject(yearDimension);
    });

    it("keeps a field declared as text a plain dimension", () => {
        const spec = widgetSpec(new ColumnChartVisualization("Orders", ordersItem()).setLabels("region", "order_date").setValue("total"));
        expect(spec.Rows[0].SummarizationField).toMatchObject({ _type: "SummarizationRegularFieldType", FieldName: "region" });
        expect(spec.Rows[1].SummarizationField).toMatchObject(yearDimension);
    });

    it("keeps the aggregation of a DateDataField passed explicitly", () => {
        const month = new DateDataField("order_date");
        month.aggregationType = DateAggregationType.Month;
        const spec = widgetSpec(new ColumnChartVisualization("Orders", ordersItem()).setLabel(month).setValue("total"));
        expect(spec.Rows[0].SummarizationField).toMatchObject({ ...yearDimension, DateAggregationType: "Month" });
    });

    const asArray = (columns: DimensionColumn | DimensionColumn[] | undefined) => Array.isArray(columns) ? columns : [columns];

    it.each([
        ["BubbleVisualization.setLabel", () => new BubbleVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["BubbleVisualization.setLabels", () => new BubbleVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["CategoryVisualizationBase.setLabel", () => new ColumnChartVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["CategoryVisualizationBase.setLabels", () => new ColumnChartVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["CategoryVisualizationBase.setCategory", () => new ColumnChartVisualization("Orders", ordersItem()).setCategory("order_date").category],
        ["ComboChartVisualization.setLabel", () => new ComboChartVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["ComboChartVisualization.setLabels", () => new ComboChartVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["CustomVisualization.setColumn", () => new CustomVisualization("Orders", ordersItem()).setColumn("order_date").columns],
        ["CustomVisualization.setColumns", () => new CustomVisualization("Orders", ordersItem()).setColumns(["order_date"]).columns],
        ["CustomVisualization.setRow", () => new CustomVisualization("Orders", ordersItem()).setRow("order_date").rows],
        ["CustomVisualization.setRows", () => new CustomVisualization("Orders", ordersItem()).setRows("order_date").rows],
        ["FinancialVisualizationBase.setLabel", () => new CandleStickVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["FinancialVisualizationBase.setLabels", () => new CandleStickVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["KpiTargetVisualization.setCategories", () => new KpiTargetVisualization("Orders", ordersItem()).setCategories(["order_date"]).categories],
        ["KpiTimeVisualization.setCategories", () => new KpiTimeVisualization("Orders", ordersItem()).setCategories(["order_date"]).categories],
        ["LinearGaugeVisualizationBase.setLabel", () => new LinearGaugeVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["LinearGaugeVisualizationBase.setLabels", () => new LinearGaugeVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["PivotVisualization.setColumn", () => new PivotVisualization("Orders", ordersItem()).setColumn("order_date").columns],
        ["PivotVisualization.setColumns", () => new PivotVisualization("Orders", ordersItem()).setColumns(["order_date"]).columns],
        ["PivotVisualization.setRow", () => new PivotVisualization("Orders", ordersItem()).setRow("order_date").rows],
        ["PivotVisualization.setRows", () => new PivotVisualization("Orders", ordersItem()).setRows(["order_date"]).rows],
        ["ScatterMapVisualization.setLabel", () => new ScatterMapVisualization("Orders", ordersItem()).setLabel("order_date").label],
        ["ScatterVisualization.setLabel", () => new ScatterVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["ScatterVisualization.setLabels", () => new ScatterVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["SingleGaugeVisualizationBase.setLabel", () => new CircularGaugeVisualization("Orders", ordersItem()).setLabel("order_date").label],
        ["SingleValueLabelsVisualizationBase.setLabel", () => new PieChartVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["SingleValueLabelsVisualizationBase.setLabels", () => new PieChartVisualization("Orders", ordersItem()).setLabels("order_date").labels],
        ["SparklineVisualization.setCategory", () => new SparklineVisualization("Orders", ordersItem()).setCategory("order_date").categories],
        ["SparklineVisualization.setCategories", () => new SparklineVisualization("Orders", ordersItem()).setCategories(["order_date"]).categories],
        ["TimeSeriesVisualization.setCategory", () => new TimeSeriesVisualization("Orders", ordersItem()).setCategory("order_date").category],
        ["TreeMapVisualization.setLabel", () => new TreeMapVisualization("Orders", ordersItem()).setLabel("order_date").labels],
        ["TreeMapVisualization.setLabels", () => new TreeMapVisualization("Orders", ordersItem()).setLabels("order_date").labels],
    ])("writes a date dimension from %s", (_setter, bind: () => DimensionColumn | DimensionColumn[] | undefined) => {
        const columns = asArray(bind());
        expect(columns).toHaveLength(1);
        expect(columns[0]?.dataField).toBeInstanceOf(DateDataField);
        expect((columns[0]?.dataField as DateDataField).aggregationType).toBe(DateAggregationType.Year);
    });
});
