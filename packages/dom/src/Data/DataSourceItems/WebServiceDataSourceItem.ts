import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { registerJsonFactory } from "../../Core/Serialization/JsonConstruction";
import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { WebServiceDataSource } from "../DataSources";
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
    }

    // A copy takes its state from the source, not from a new resource item and data source.
    static { registerJsonFactory(this, () => Object.setPrototypeOf(new DataSourceItem(), WebServiceDataSourceItem.prototype)); }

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

    //the resource item uses the web service data source itself, so settings made on it later, such as anonymous
    //authentication, are saved too
    protected override updateResourceItemDataSource(dataSource: DataSource): void {
        const resource = this.create(WebServiceDataSource, dataSource);
        if (resource !== dataSource) resource.properties = { ...dataSource.properties };
        if (!resource.title && this.resourceItem?.title) resource.title = this.resourceItem.title;

        const url = this.resourceItem?.properties["Url"];
        if (url !== undefined) resource.url = url;

        this.resourceItemDataSource = resource;
        if (this.resourceItem) this.resourceItem.dataSource = resource;
    }
}
