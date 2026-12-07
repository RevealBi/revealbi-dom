import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { SqliteDataSource } from "../DataSources";

// The server sets what the item reads (database, table, query), in the data source item provider.
// SQLite always processes data on the server, so the item has no processDataOnServer.
export class SqliteDataSourceItem extends DataSourceItem {
    constructor(title: string, dataSource: DataSource) {
        super(title, dataSource);
    }

    protected override createDataSourceInstance(dataSource: DataSource): DataSource {
        return this.create(SqliteDataSource, dataSource);
    }
}
