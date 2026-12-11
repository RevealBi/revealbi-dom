import { DataSource } from "../DataSource";
import { MicrosoftOneDriveDataSource } from "../DataSources";
import { CloudFileDataSourceItem } from "./CloudFileDataSourceItem";

/**
 * An Excel, CSV or JSON file in OneDrive. The item wraps a OneDrive resource item that has the file's id.
 */
export class MicrosoftOneDriveDataSourceItem extends CloudFileDataSourceItem {
    /**
     * @param title The item's title.
     * @param identifier OneDrive's id for the file.
     * @param dataSource The OneDrive data source. A new one is created when it is not given.
     */
    constructor(title: string, identifier?: string, dataSource?: DataSource) {
        super(title, identifier, dataSource);
    }

    protected override createResourceDataSource(dataSource: DataSource): DataSource {
        return this.create(MicrosoftOneDriveDataSource, dataSource);
    }
}
