import { IField } from "../../Visualizations";
import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { CsvDataSource, ExcelDataSource, JsonDataSource } from "../DataSources";
import { buildJsonConfig } from "./RestDataSourceItem";

/**
 * A file that Reveal reads through a resource item, such as a file on the server or in cloud storage. The item is a JSON item
 * (or a CSV or Excel one, see `useCsv` and `useExcel`) that wraps a resource item of the storage that holds the file.
 */
export abstract class ResourceFileDataSourceItem extends DataSourceItem {
    protected constructor(title: string, resourceDataSource: DataSource) {
        super(title, new JsonDataSource());

        this.resourceItem = new DataSourceItem();
        this.resourceItem.id = this.id;
        this.resourceItem.title = title;
        this.resourceItem.hasTabularData = false;
        this.resourceItem.hasAsset = true;
        this.setResourceDataSource(resourceDataSource);
    }

    /** Reads the file as CSV. */
    useCsv(): void {
        this.useFormat(new CsvDataSource());
    }

    /**
     * Reads the file as an Excel workbook.
     * @param sheet The sheet to read. Reveal reads the first one when it is not given.
     */
    useExcel(sheet?: string): void {
        this.useFormat(new ExcelDataSource());
        if (sheet) {
            this.properties["Sheet"] = sheet;
        }
    }

    /** Reads the file as JSON. */
    useJson(): void {
        this.useFormat(new JsonDataSource());
        if (this.fields.length) this.onFieldsPropertyChanged(this.fields);
    }

    protected setResourceDataSource(dataSource: DataSource): void {
        this.resourceItemDataSource = this.createResourceDataSource(dataSource);
        if (this.resourceItem) this.resourceItem.dataSource = this.resourceItemDataSource;
    }

    /** The data source of the resource item: the storage that holds the file. */
    protected abstract createResourceDataSource(dataSource: DataSource): DataSource;

    //the JSON provider needs the column config to load the data, as for REST items
    protected override onFieldsPropertyChanged(fields: IField[]): void {
        if (this.dataSource instanceof JsonDataSource) this.parameters["config"] = buildJsonConfig(fields);
    }

    private useFormat(dataSource: DataSource): void {
        delete this.parameters["config"];
        delete this.properties["Sheet"];
        super.dataSource = dataSource;
    }
}
