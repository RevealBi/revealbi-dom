import { DataSource } from "../DataSource";
import { LocalFileDataSource } from "../DataSources";
import { ResourceFileDataSourceItem } from "./ResourceFileDataSourceItem";

/**
 * An Excel, CSV or JSON file on the server, in the folder Reveal reads local files from. The item wraps a LOCALFILE
 * resource item that has the file's `local:/` URI.
 */
export class LocalFileDataSourceItem extends ResourceFileDataSourceItem {
    /**
     * @param title The item's title.
     * @param path The file's path in the local files folder, such as `Sales/Orders.xlsx`, or its `local:/` URI. The item
     * reads the file as Excel when the path ends in `.xlsx` or `.xls`, as CSV when it ends in `.csv`, and as JSON otherwise;
     * `useExcel`, `useCsv` and `useJson` change that.
     */
    constructor(title: string, path?: string) {
        super(title, new LocalFileDataSource());

        if (path !== undefined) {
            this.path = path;
            this.useFormatOf(path);
        }
    }

    /**
     * The file's `local:/` URI. A path set without the `local:` scheme, such as `Sales/Orders.xlsx` or `/Sales/Orders.xlsx`,
     * is written as `local:/Sales/Orders.xlsx`.
     */
    get path(): string {
        return this.resourceItem?.properties["URI"];
    }

    set path(value: string) {
        if (this.resourceItem) this.resourceItem.properties["URI"] = toLocalUri(value);
    }

    protected override createResourceDataSource(dataSource: DataSource): DataSource {
        return this.create(LocalFileDataSource, dataSource);
    }

    private useFormatOf(path: string): void {
        const extension = path.substring(path.lastIndexOf(".")).toLowerCase();
        if (extension === ".xlsx" || extension === ".xls") {
            this.useExcel();
        } else if (extension === ".csv") {
            this.useCsv();
        }
    }
}

function toLocalUri(path: string): string {
    if (/^local:/i.test(path)) return path;
    return `local:/${path.replace(/^[\\/]+/, "")}`;
}
