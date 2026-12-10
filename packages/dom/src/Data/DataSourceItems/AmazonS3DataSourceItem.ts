import { registerJsonFactory } from "../../Core/Serialization/JsonConstruction";
import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { AmazonS3DataSource, CsvDataSource, ExcelDataSource, JsonDataSource } from "../DataSources";
import { IField } from "../../Visualizations";
import { buildJsonConfig } from "./RestDataSourceItem";

/**
 * A file in an Amazon S3 bucket. AMAZON_S3 only provides a resource, so the item is a JSON item (or a CSV or Excel
 * one, see `useCsv` and `useExcel`) that wraps an AMAZON_S3 resource item.
 */
export class AmazonS3DataSourceItem extends DataSourceItem {
    constructor(title: string, dataSource: DataSource) {
        super(title, new JsonDataSource());

        this.resourceItem = new DataSourceItem();
        this.resourceItem.title = title;
        this.setResourceDataSource(dataSource ?? new DataSource());
    }

    // A copy takes its state from the source, not from a new resource item and data source.
    static { registerJsonFactory(this, () => Object.setPrototypeOf(new DataSourceItem(), AmazonS3DataSourceItem.prototype)); }

    /**
     * Gets the data source (JSON, CSV or Excel) the item reads the file with. Setting it sets the Amazon S3 data source
     * of the resource the item wraps, as passing it to the constructor does.
     */
    override get dataSource(): DataSource | null {
        return super.dataSource;
    }
    override set dataSource(value: DataSource | null) {
        this.setResourceDataSource(value ?? new DataSource());
    }

    get bucketName(): string {
        return this.resourceItem?.properties["bucketName"];
    }

    set bucketName(value: string) {
        if (this.resourceItem) this.resourceItem.properties["bucketName"] = value;
    }

    get key(): string {
        return this.resourceItem?.properties["key"];
    }

    set key(value: string) {
        if (this.resourceItem) this.resourceItem.properties["key"] = value;
    }

    useCsv(): void {
        delete this.parameters["config"];
        super.dataSource = new CsvDataSource();
    }

    useExcel(sheet?: string): void {
        delete this.parameters["config"];
        super.dataSource = new ExcelDataSource();
        if (sheet) {
            this.properties["Sheet"] = sheet;
        }
    }

    private setResourceDataSource(dataSource: DataSource): void {
        this.resourceItemDataSource = this.create(AmazonS3DataSource, dataSource);
        if (!this.resourceItemDataSource.title && this.resourceItem?.title) this.resourceItemDataSource.title = this.resourceItem.title;
        if (this.resourceItem) this.resourceItem.dataSource = this.resourceItemDataSource;
    }

    //the JSON provider needs the column config to load the data, as for REST items
    protected override onFieldsPropertyChanged(fields: IField[]): void {
        if (this.dataSource instanceof JsonDataSource) this.parameters["config"] = buildJsonConfig(fields);
    }
}
