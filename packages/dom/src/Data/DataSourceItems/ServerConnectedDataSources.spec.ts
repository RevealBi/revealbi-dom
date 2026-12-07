import { describe, expect, it } from "vitest";
import {
    AzureCosmosDbDataSource, AzureCosmosDbDataSourceItem, ClickHouseDataSource, ClickHouseDataSourceItem, CubeDataSource, CubeDataSourceItem,
    DataSourceItem, DuckDbDataSource, DuckDbDataSourceItem, GridVisualization, MariaDbDataSource, MariaDbDataSourceItem, NumberField,
    RdashDocument, SqliteDataSource, SqliteDataSourceItem
} from "../../index";
import { IProcessDataOnServer } from "../Interfaces/IProcessDataOnServer";

// Each connector writes only its identity; the server's providers set the connection and what the item reads.
const connectors = [
    { provider: "CLICKHOUSE", dataSource: ClickHouseDataSource, item: ClickHouseDataSourceItem, serverProcessing: true },
    { provider: "DUCKDB", dataSource: DuckDbDataSource, item: DuckDbDataSourceItem, serverProcessing: true },
    { provider: "SQLITE", dataSource: SqliteDataSource, item: SqliteDataSourceItem, serverProcessing: false },
    { provider: "MARIADB", dataSource: MariaDbDataSource, item: MariaDbDataSourceItem, serverProcessing: true },
    { provider: "AZURE_COSMOSDB", dataSource: AzureCosmosDbDataSource, item: AzureCosmosDbDataSourceItem, serverProcessing: true },
    { provider: "CUBE", dataSource: CubeDataSource, item: CubeDataSourceItem, serverProcessing: false },
];

// The parts of the saved dashboard JSON that these tests read.
interface SavedProperties { [key: string]: unknown }
interface SavedDashboard {
    DataSources: { Id: string; Properties: SavedProperties }[];
    Widgets: { DataSpec: { DataSourceItem: { Id: string; DataSourceId: string; Title: string; Properties: SavedProperties } } }[];
}

const save = (item: DataSourceItem): SavedDashboard => {
    item.fields = [new NumberField("Amount")];
    const document = new RdashDocument("Connectors");
    document.visualizations.push(new GridVisualization("Grid", item).setColumns("Amount"));
    return document.toJson() as SavedDashboard;
};

describe("data sources whose connection the server sets", () => {
    it.each(connectors)("writes $provider with the id, title and provider only", ({ provider, dataSource, item: Item, serverProcessing }) => {
        const source = new dataSource("Sales", "Northwind");
        source.id = "sales-ds";
        const item = new Item("Invoices", source);
        item.id = "invoices";

        const json = save(item);
        const savedItem = json.Widgets[0].DataSpec.DataSourceItem;
        const savedSource = json.DataSources.find(ds => ds.Id === "sales-ds");

        expect(savedSource).toEqual({
            _type: "DataSourceType", Id: "sales-ds", Provider: provider, Description: "Sales", Subtitle: "Northwind", Properties: {}
        });
        expect(savedItem.Id).toBe("invoices");
        expect(savedItem.DataSourceId).toBe("sales-ds");
        expect(savedItem.Title).toBe("Invoices");
        expect(savedItem.Properties).toEqual(serverProcessing ? { ServerAggregation: true } : {});
    });

    it.each(connectors.filter(c => c.serverProcessing))("$provider processes data on the server unless turned off", ({ dataSource, item: Item }) => {
        const item = new Item("Invoices", new dataSource("Sales")) as DataSourceItem & IProcessDataOnServer;
        expect(item.processDataOnServer).toBe(true);

        item.processDataOnServer = false;

        expect(item.properties).toEqual({ ServerAggregation: false });
    });

    it.each(connectors)("loads $provider as its classes and keeps the keys the SDK wrote", ({ provider, dataSource, item: Item }) => {
        // A dashboard as the SDK saves it after the server's providers set the connection and the table.
        const source = new dataSource("Sales");
        source.id = "sales-ds";
        const sdkJson = save(new Item("Invoices", source));
        sdkJson.DataSources[0].Properties = { Host: "db.example.com" };
        sdkJson.Widgets[0].DataSpec.DataSourceItem.Properties = { Database: "northwind", Table: "invoices" };

        const document = RdashDocument.loadFromJson(JSON.stringify(sdkJson));
        const item = document.visualizations[0].dataDefinition!.dataSourceItem!;
        const json = document.toJson() as SavedDashboard;

        expect(document.dataSources[0]).toBeInstanceOf(dataSource);
        expect(item).toBeInstanceOf(Item);
        expect(json.DataSources[0].Properties).toEqual({ Host: "db.example.com" });
        expect(json.Widgets[0].DataSpec.DataSourceItem.Properties).toEqual({ Database: "northwind", Table: "invoices" });
    });
});
