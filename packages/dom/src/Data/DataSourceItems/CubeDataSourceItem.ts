import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { CubeDataSource } from "../DataSources";

// The server sets what the item reads (the cube), in the data source item provider.
export class CubeDataSourceItem extends DataSourceItem {
    constructor(title: string, dataSource: DataSource) {
        super(title, dataSource);
        this.hasTabularData = false;
    }

    protected override createDataSourceInstance(dataSource: DataSource): DataSource {
        return this.create(CubeDataSource, dataSource);
    }
}
