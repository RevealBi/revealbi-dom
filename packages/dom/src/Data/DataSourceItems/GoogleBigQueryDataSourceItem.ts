import { DataSource } from "../DataSource";
import { GoogleBigQueryDataSource } from "../DataSources";
import { TableDataSourceItem } from "../TableDataSourceItem";


export class GoogleBigQueryDataSourceItem extends TableDataSourceItem {
    constructor(title: string, dataSource: DataSource) {
        super(title, dataSource);
    }

    get dataSetId(): string {
        return this.properties["datasetId"] ?? this.properties["DataSetId"];
    }

    set dataSetId(value: string) {
        this.properties["datasetId"] = value;
        delete this.properties["DataSetId"];
    }

    get projectId(): string {
        return this.properties["projectId"] ?? this.properties["ProjectId"];
    }

    set projectId(value: string) {
        this.properties["projectId"] = value;
        delete this.properties["ProjectId"];
    }

    override get table(): string {
        return this.properties["tableId"] ?? this.properties["Table"];
    }

    override set table(value: string) {
        this.properties["tableId"] = value;
        delete this.properties["Table"];
    }

    protected override createDataSourceInstance(dataSource: DataSource): DataSource {
        return this.create(GoogleBigQueryDataSource, dataSource);
    }
}
