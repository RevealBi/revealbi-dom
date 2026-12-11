import { DataSource } from "../DataSource";
import { GoogleDriveDataSource } from "../DataSources";
import { CloudFileDataSourceItem } from "./CloudFileDataSourceItem";

/**
 * An Excel, CSV or JSON file in Google Drive. The item wraps a Google Drive resource item that has the file's id.
 */
export class GoogleDriveDataSourceItem extends CloudFileDataSourceItem {
    /**
     * @param title The item's title.
     * @param identifier Google Drive's id for the file.
     * @param dataSource The Google Drive data source. A new one is created when it is not given.
     */
    constructor(title: string, identifier?: string, dataSource?: DataSource) {
        super(title, identifier, dataSource);
    }

    protected override createResourceDataSource(dataSource: DataSource): DataSource {
        return this.create(GoogleDriveDataSource, dataSource);
    }
}
