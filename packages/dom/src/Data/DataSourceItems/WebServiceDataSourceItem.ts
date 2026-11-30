import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { DataSource } from "../DataSource";
import { RestDataSourceItem } from "./RestDataSourceItem";

/**
 * A web service item. WEBSERVICE only provides a resource, so the item is a JSON item (or a CSV or Excel one,
 * see `useCsv` and `useExcel`) that wraps a WEBSERVICE resource item.
 */
export class WebServiceDataSourceItem extends RestDataSourceItem {
    constructor(title: string);
    constructor(title: string, url: string);
    constructor(title: string, url: string, dataSource: DataSource);
    constructor(title: string, dataSource: DataSource);
    constructor(title: string, urlOrDataSource?: string | DataSource, dataSource?: DataSource) {
        super(title, urlOrDataSource as string, dataSource as DataSource);

        //keep the settings of the web service data source passed in, such as anonymous authentication
        const source = typeof urlOrDataSource === "string" ? dataSource : urlOrDataSource;
        if (source && this.resourceItemDataSource) {
            this.resourceItemDataSource.properties = { ...source.properties, ...this.resourceItemDataSource.properties };
        }
    }

    get url(): string {
        return this.uri;
    }

    set url(value: string) {
        this.uri = value;
    }

    protected override initializeResourceItem(title: string): void {
        super.initializeResourceItem(title);
        if (this.resourceItemDataSource) this.resourceItemDataSource.provider = DataSourceProvider.WebService;
    }
}
