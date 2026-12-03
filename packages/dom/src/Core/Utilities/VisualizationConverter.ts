import { IVisualization } from "../../Visualizations/Interfaces/IVisualization";
import { ChartType } from "../../Visualizations/Enums";
import { TabularColumn } from "../../Visualizations/Primitives/TabularColumn";
import { CategoryVisualizationBase } from "../../Visualizations/CategoryVisualizationBase";
import { GridVisualization } from "../../Visualizations/GridVisualization";
import { TabularDataDefinition } from "../../Visualizations/DataDefinitions/TabularDataDefinition";
import { FinancialVisualizationBase } from "../../Visualizations/FinancialVisualizationBase";
import { SingleGaugeVisualizationBase } from "../../Visualizations/SingleGaugeVisualizationBase";
import { LinearGaugeVisualizationBase } from "../../Visualizations/LinearGaugeVisualizationBase";
import { SingleValueLabelsVisualizationBase } from "../../Visualizations/SingleValueLabelsVisualizationBase";
import { DimensionColumn } from "../../Visualizations/Primitives/DimensionColumn";
import { MeasureColumn } from "../../Visualizations/Primitives/MeasureColumn";
import { BubbleVisualization } from "../../Visualizations/BubbleVisualization";
import { ScatterVisualization } from "../../Visualizations/ScatterVisualization";
import { ScatterMapVisualization } from "../../Visualizations/ScatterMapVisualization";
import { ChoroplethVisualization } from "../../Visualizations/ChoroplethVisualization";
import { SparklineVisualization } from "../../Visualizations/SparklineVisualization";
import { TreeMapVisualization } from "../../Visualizations/TreeMapVisualization";
import { PivotVisualization } from "../../Visualizations/PivotVisualization";
import { TimeSeriesVisualization } from "../../Visualizations/TimeSeriesVisualization";
import { KpiTimeVisualization } from "../../Visualizations/KpiTimeVisualization";
import { KpiTargetVisualization } from "../../Visualizations/KpiTargetVisualization";
import { NumberDataField } from "../../Visualizations/Primitives/NumberDataField";
import { NumberField } from "../../Visualizations/Primitives/NumberField";
import { JsonConvert } from "../Serialization/JsonConvert";
import { CloneUtility } from "./CloneUtility";

export interface GridConversionOptions {
    includeAllFields?: boolean;
}

export class VisualizationConverter {
    
    static toGrid(sourceViz: IVisualization, options?: GridConversionOptions): GridVisualization | null {
        if (sourceViz === undefined || sourceViz === null) {
            console.warn("Source visualization is null or undefined.");
            return null;
        }

        if (!VisualizationConverter.canConvertToGrid(sourceViz.chartType)) {
            console.warn(`Visualization of type ${sourceViz.chartType} cannot be converted to Grid.`);
            return null;
        }

        const tabularDataDef = sourceViz.dataDefinition as TabularDataDefinition;
        if (!tabularDataDef || !tabularDataDef.dataSourceItem) {
            console.warn("Source visualization does not have a valid TabularDataDefinition or DataSourceItem.");
            return null;
        }

        const valuesByFieldName = new Map<string, NumberDataField>();
        const columns = options?.includeAllFields 
            ? VisualizationConverter.extractAllFields(tabularDataDef)
            : VisualizationConverter.extractColumns(sourceViz, valuesByFieldName);
            
        if (!columns || columns.length === 0) {
            return null;
        }

        const gridViz = new GridVisualization(
            sourceViz.title || 'Grid',
            tabularDataDef.dataSourceItem
        );

        // The grid keeps the source visualization's own fields (filters, formatting, sorting, calculated
        // expressions), not the item's, which may be a loaded item's union of every visualization's fields.
        const gridFields = tabularDataDef.fields.map(field => CloneUtility.clone(field));
        // Like Reveal's editor, a value's column takes the value's own formatting and conditional formatting.
        gridFields.forEach(field => {
            const value = valuesByFieldName.get(field.fieldName);
            if (!value) {
                return;
            }
            if (field instanceof NumberField && value.formatting) {
                field.formatting = CloneUtility.clone(value.formatting);
            }
            // Copied through JSON: the serialized rules (Definitions) are still the chart's own objects.
            (field as any).conditionalFormatting = value.conditionalFormatting ? JSON.parse(JSON.stringify(JsonConvert.serializeObject(value.conditionalFormatting))) : undefined;
        });
        (gridViz.dataDefinition as TabularDataDefinition).fields = gridFields;
        gridViz.columns = columns;
        gridViz.id = sourceViz.id;
        gridViz.backgroundColor = sourceViz.backgroundColor;
        gridViz.isTitleVisible = sourceViz.isTitleVisible;
        gridViz.columnSpan = sourceViz.columnSpan;
        gridViz.rowSpan = sourceViz.rowSpan;

        return gridViz;
    }

    private static canConvertToGrid(chartType: ChartType): boolean {
        return chartType !== ChartType.TextBox && 
               chartType !== ChartType.Custom && 
               chartType !== ChartType.Grid;
    }

    // Like Reveal's editor when it switches a chart to a grid, every column is visible, even for a value hidden in the chart,
    // and post-calculated values are skipped, since their fields aren't fields of the grid's data.
    private static extractColumns(sourceViz: IVisualization, valuesByFieldName: Map<string, NumberDataField>): TabularColumn[] | null {
        const addedFieldNames = new Set<string>();
        const columns: TabularColumn[] = [];

        const addColumn = (fieldName: string | undefined) => {
            if (!fieldName || addedFieldNames.has(fieldName)) {
                return false;
            }
            columns.push(new TabularColumn(fieldName));
            addedFieldNames.add(fieldName);
            return true;
        };

        const addDimensionColumns = (dims: DimensionColumn[] | undefined) => {
            dims?.forEach(dim => addColumn(dim.dataField?.fieldName));
        };

        const addMeasureColumns = (measures: MeasureColumn[] | undefined) => {
            measures?.forEach(measure => {
                const value = measure.dataField;
                if (value?.isCalculated) {
                    return;
                }
                if (addColumn(value?.fieldName) && value instanceof NumberDataField) {
                    valuesByFieldName.set(value.fieldName!, value);
                }
            });
        };

        // Category-based visualizations
        if (sourceViz instanceof CategoryVisualizationBase) {
            addColumn(sourceViz.category?.dataField?.fieldName);
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.values);
        }
        // Financial visualizations (Candlestick, OHLC)
        else if (sourceViz instanceof FinancialVisualizationBase) {
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.opens);
            addMeasureColumns(sourceViz.highs);
            addMeasureColumns(sourceViz.lows);
            addMeasureColumns(sourceViz.closes);
        }
        // Single gauge visualizations (Text, CircularGauge)
        else if (sourceViz instanceof SingleGaugeVisualizationBase) {
            addColumn(sourceViz.label?.dataField?.fieldName);
            addMeasureColumns(sourceViz.values);
        }
        // Linear gauge visualizations (LinearGauge, BulletGraph)
        else if (sourceViz instanceof LinearGaugeVisualizationBase) {
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.values);
        }
        // Single value with labels (Pie, Doughnut, Funnel - already handled by CategoryVisualizationBase)
        else if (sourceViz instanceof SingleValueLabelsVisualizationBase) {
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.values);
        }
        // Handle specific visualization types by instanceof checks
        else if (sourceViz instanceof BubbleVisualization) {
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.xAxes);
            addMeasureColumns(sourceViz.yAxes);
            addMeasureColumns(sourceViz.radius);
        }
        else if (sourceViz instanceof ScatterVisualization) {
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.xAxes);
            addMeasureColumns(sourceViz.yAxes);
        }
        else if (sourceViz instanceof ScatterMapVisualization) {
            addColumn(sourceViz.label?.dataField?.fieldName);
            addColumn(sourceViz.latitude?.dataField?.fieldName);
            addColumn(sourceViz.longitude?.dataField?.fieldName);
            addColumn(sourceViz.mapColorCategory?.dataField?.fieldName);
            addMeasureColumns(sourceViz.mapColor);
            addMeasureColumns(sourceViz.bubbleRadius);
        }
        else if (sourceViz instanceof ChoroplethVisualization) {
            addDimensionColumns(sourceViz.locations);
            addMeasureColumns(sourceViz.values);
        }
        else if (sourceViz instanceof SparklineVisualization) {
            addColumn(sourceViz.date?.dataField?.fieldName);
            addDimensionColumns(sourceViz.categories);
            addMeasureColumns(sourceViz.values);
        }
        else if (sourceViz instanceof TreeMapVisualization) {
            addDimensionColumns(sourceViz.labels);
            addMeasureColumns(sourceViz.values);
        }
        else if (sourceViz instanceof PivotVisualization) {
            addDimensionColumns(sourceViz.rows);
            addDimensionColumns(sourceViz.columns);
            addMeasureColumns(sourceViz.values);
        }
        else if (sourceViz instanceof TimeSeriesVisualization) {
            addColumn(sourceViz.date?.dataField?.fieldName);
            addColumn(sourceViz.category?.dataField?.fieldName);
            addMeasureColumns(sourceViz.values);
        }
        else if (sourceViz instanceof KpiTimeVisualization) {
            addColumn(sourceViz.date?.dataField?.fieldName);
            addMeasureColumns(sourceViz.values);
        }
        else if (sourceViz instanceof KpiTargetVisualization) {
            addColumn(sourceViz.date?.dataField?.fieldName);
            addDimensionColumns(sourceViz.categories);
            addMeasureColumns(sourceViz.values);
            addMeasureColumns(sourceViz.targets);
        }

        return columns.length > 0 ? columns : null;
    }

    private static extractAllFields(tabularDataDef: TabularDataDefinition): TabularColumn[] | null {
        const addedFieldNames = new Set<string>();
        const columns: TabularColumn[] = [];

        tabularDataDef.fields.forEach(field => {
            const fieldName = field.fieldName;
            if (fieldName && !addedFieldNames.has(fieldName)) {
                columns.push(new TabularColumn(fieldName));
                addedFieldNames.add(fieldName);
            }
        });

        return columns.length > 0 ? columns : null;
    }
}
