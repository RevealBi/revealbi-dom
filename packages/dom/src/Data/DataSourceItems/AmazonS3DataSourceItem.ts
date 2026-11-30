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

        this.resourceItemDataSource = this.create(AmazonS3DataSource, dataSource ?? new DataSource());
        if (!this.resourceItemDataSource.title) this.resourceItemDataSource.title = title;
        this.resourceItem = new DataSourceItem();
        this.resourceItem.dataSource = this.resourceItemDataSource;
        this.resourceItem.title = title;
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
        this.dataSource = new CsvDataSource();
    }

    useExcel(sheet?: string): void {
        delete this.parameters["config"];
        this.dataSource = new ExcelDataSource();
        if (sheet) {
            this.properties["Sheet"] = sheet;
        }
    }

    //the JSON provider needs the column config to load the data, as for REST items
    protected override onFieldsPropertyChanged(fields: IField[]): void {
        if (this.dataSource instanceof JsonDataSource) this.parameters["config"] = buildJsonConfig(fields);
    }
}
