import { DataSource } from "../DataSource";
import { ResourceFileDataSourceItem } from "./ResourceFileDataSourceItem";

/**
 * A file in cloud storage, identified by the storage's id for it. The item is a JSON item (or a CSV or Excel one, see `useCsv`
 * and `useExcel`) that wraps a resource item of the storage's data source.
 */
export abstract class CloudFileDataSourceItem extends ResourceFileDataSourceItem {
    protected constructor(title: string, identifier: string | undefined, dataSource: DataSource | undefined) {
        super(title, dataSource ?? new DataSource());
        if (identifier !== undefined) this.identifier = identifier;
    }

    /**
     * Gets the data source (JSON, CSV or Excel) the item reads the file with. Setting it sets the cloud storage data source
     * of the resource the item wraps, as passing it to the constructor does.
     */
    override get dataSource(): DataSource | null {
        return super.dataSource;
    }
    override set dataSource(value: DataSource | null) {
        this.setResourceDataSource(value ?? new DataSource());
    }

    /** The cloud storage's id for the file. */
    get identifier(): string {
        return this.resourceItem?.properties["Identifier"];
    }

    set identifier(value: string) {
        if (this.resourceItem) this.resourceItem.properties["Identifier"] = value;
    }

    protected override setResourceDataSource(dataSource: DataSource): void {
        super.setResourceDataSource(dataSource);
        if (this.resourceItemDataSource && !this.resourceItemDataSource.title && this.resourceItem?.title) {
            this.resourceItemDataSource.title = this.resourceItem.title;
        }
    }
}
