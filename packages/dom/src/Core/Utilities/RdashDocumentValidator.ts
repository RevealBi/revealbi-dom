import { DataSource } from "../../Data/DataSource";
import { DataSourceItem } from "../../Data/DataSourceItem";
import { RdashDocument } from "../../RdashDocument";
import { ResourceDataDefinition } from "../../Visualizations/DataDefinitions/ResourceDataDefinition";
import { TabularDataDefinition } from "../../Visualizations/DataDefinitions/TabularDataDefinition";
import { XmlaDataDefinition } from "../../Visualizations/DataDefinitions/XmlaDataDefinition";
import { DashboardDateFilter } from "../../Filters/DashboardDateFilter";

export class RdashDocumentValidator {

    static validate(document: RdashDocument): void {
        this.fixVisualizations(document);
        this.reorderDashboardFilters(document);
    }

    private static fixVisualizations(document: RdashDocument): void {
        const dataSources: Record<string, DataSource> = {};

        for (const visualization of document.visualizations) {
            const dataDefinition = visualization.dataDefinition;
            if (dataDefinition instanceof TabularDataDefinition || dataDefinition instanceof ResourceDataDefinition) {
                if (!dataDefinition.dataSourceItem) {
                    throw new Error(`DataSourceItem for visualization ${visualization.title} is null.`);
                }

                if (dataDefinition instanceof TabularDataDefinition) {
                    this.fixFields(dataDefinition);
                    this.fixJoinedTables(dataDefinition);
                }

                this.fixDataSources(document, dataDefinition.dataSourceItem, dataSources);

                if (dataDefinition instanceof TabularDataDefinition) {
                    for (const table of dataDefinition.additionalTables) {
                        if (table.dataDefinition?.dataSourceItem) {
                            this.fixDataSources(document, table.dataDefinition.dataSourceItem, dataSources);
                        }
                    }
                }
            } else if (dataDefinition instanceof XmlaDataDefinition && dataDefinition.dataSourceItem) {
                this.fixDataSources(document, dataDefinition.dataSourceItem, dataSources);
            }
        }

        this.updateDocumentDataSources(document, dataSources);
    }

    private static fixFields(tdd: TabularDataDefinition): void {    
        if (!tdd.fields || tdd.fields.length === 0) {
            throw new Error(`Fields for DataSourceItem ${tdd.dataSourceItem?.title} is null.`);
        }

        //todo: remove duplicate fields
    }

    // Joining the same alias twice writes the table once.
    private static fixJoinedTables(tdd: TabularDataDefinition): void {
        tdd.additionalTables = tdd.additionalTables.filter((table, index) =>
            tdd.additionalTables.findIndex(other => other.alias === table.alias) === index);
    }

    private static fixDataSources(document: RdashDocument, dataSourceItem: DataSourceItem, dataSources: Record<string, DataSource>): void {
        const handleDataSource = (dataSource: DataSource | null | undefined) => {
            if (!dataSource) return;
    
            if (dataSource instanceof DataSource && !dataSources[dataSource.id]) {
                dataSources[dataSource.id] = dataSource;
            } else if (typeof dataSource === 'object') {
                const newDataSource = new DataSource();
                Object.assign(newDataSource, dataSource);
                newDataSource.properties = { ...(dataSource as DataSource).properties };
                newDataSource.copySettingsFrom(dataSource as DataSource);
                dataSources[newDataSource.id] = newDataSource;
            }
        };
    
        handleDataSource(dataSourceItem.dataSource);
    
        if (!dataSourceItem.dataSource) {
            this.validateManuallyAddedDataSourceItem(document, dataSourceItem);
        }
    
        handleDataSource(dataSourceItem.resourceItemDataSource);
    }

    private static validateManuallyAddedDataSourceItem(document: RdashDocument, dsi: DataSourceItem): void {
        const ds = document.dataSources?.find(x => x.id === dsi.dataSourceId);
        if (!ds) {
            console.warn(`Data source with id ${dsi.dataSourceId} not found in the RdashDocument.dataSources collection.`);
        }

        if (dsi.resourceItem) {
            const rds = document.dataSources?.find(x => x.id === dsi.resourceItem?.dataSourceId);
            if (!rds) {
                console.warn(`ResourceItem with data source id ${dsi.resourceItem.dataSourceId} not found in the RdashDocument.dataSources collection.`);
            }
        }
    }

    private static updateDocumentDataSources(document: RdashDocument, dataSources: Record<string, DataSource>): void {
        // Skip data sources the document already has (added by hand, or by an earlier serialization), so none is written twice.
        const existing = document.dataSources ?? [];
        const existingIds = new Set(existing.map(dataSource => dataSource.id));
        document.dataSources = [...existing, ...Object.values(dataSources).filter(dataSource => !existingIds.has(dataSource.id))];
    }

    private static reorderDashboardFilters(document: RdashDocument): void {
        // Make sure the DashboardDateFilter is the first item in the collection
        const dashboardDateFilter = document.filters.find(f => f instanceof DashboardDateFilter);
        if (dashboardDateFilter) {
            const index = document.filters.indexOf(dashboardDateFilter);
            if (index > -1) {
                document.filters.splice(index, 1); // Remove the filter
                document.filters.unshift(dashboardDateFilter); // Add it to the beginning
            }
        }
    }
}
