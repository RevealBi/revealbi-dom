import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { DataSource } from "../DataSource";
import { DataSourceItem } from "../DataSourceItem";
import { GoogleSheetsDataSource } from "../DataSources";

/**
 * A Google Sheets item. It wraps a Google Drive resource item that identifies the spreadsheet.
 */
export class GoogleSheetsDataSourceItem extends DataSourceItem {
    constructor(title: string, identifier: string);
    constructor(title: string, dataSource: DataSource);
    constructor(title: string, identifierOrDataSource: string | DataSource) {
        super(title, typeof identifierOrDataSource === "string" ? new GoogleSheetsDataSource() : identifierOrDataSource);

        this.resourceItemDataSource = new DataSource();
        this.resourceItemDataSource.provider = DataSourceProvider.GoogleDrive;
        this.resourceItemDataSource.title = title;
        this.resourceItem = new DataSourceItem();
        this.resourceItem.dataSource = this.resourceItemDataSource;
        this.resourceItem.title = title;

        if (typeof identifierOrDataSource === "string") {
            this.identifier = identifierOrDataSource;
        }
    }

    get firstRowContainsLabels(): boolean {
        return this.parameters["TITLES_IN_FIRST_ROW"] ?? this.properties["FirstRowContainsLabels"];
    }

    set firstRowContainsLabels(value: boolean) {
        this.parameters["TITLES_IN_FIRST_ROW"] = value;
        delete this.properties["FirstRowContainsLabels"];
    }

    /** The id of the spreadsheet in Google Drive. */
    get identifier(): string {
        return this.resourceItem?.properties["Identifier"];
    }

    set identifier(value: string) {
        if (this.resourceItem) this.resourceItem.properties["Identifier"] = value;
    }

    get namedRange(): string {
        return this.properties["NamedRange"];
    }

    set namedRange(value: string) {
        this.properties["NamedRange"] = value;
    }

    get pivotTable(): string {
        return this.properties["PivotTable"];
    }

    set pivotTable(value: string) {
        this.properties["PivotTable"] = value;
    }

    get sheet(): string {
        return this.properties["Sheet"];
    }

    set sheet(value: string) {
        this.properties["Sheet"] = value;
    }

    protected override createDataSourceInstance(dataSource: DataSource): DataSource {
        return this.create(GoogleSheetsDataSource, dataSource);
    }
}
