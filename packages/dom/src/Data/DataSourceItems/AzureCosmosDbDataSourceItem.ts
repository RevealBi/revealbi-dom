import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { AzureCosmosDbDataSource } from "../DataSources";
import { IProcessDataOnServer } from "../Interfaces/IProcessDataOnServer";

// The server sets what the item reads (database, table, query), in the data source item provider.
export class AzureCosmosDbDataSourceItem extends DataSourceItem implements IProcessDataOnServer {
    constructor(title: string, dataSource: DataSource) {
        super(title, dataSource);
        this.processDataOnServer = true;
    }

    get processDataOnServer(): boolean {
        return this.properties["ServerAggregation"];
    }

    set processDataOnServer(value: boolean) {
        this.properties["ServerAggregation"] = value;
    }

    protected override createDataSourceInstance(dataSource: DataSource): DataSource {
        return this.create(AzureCosmosDbDataSource, dataSource);
    }
}
