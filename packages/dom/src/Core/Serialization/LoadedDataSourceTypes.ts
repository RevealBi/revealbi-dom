import { DataSourceProvider } from "../Constants/DataSourceProvider";
import { DataSource } from "../../Data/DataSource";
import { DataSourceItem, JoinTable } from "../../Data/DataSourceItem";
import {
    AmazonAthenaDataSource, AmazonRedshiftDataSource, AmazonS3DataSource, AzureCosmosDbDataSource, ClickHouseDataSource, CsvDataSource,
    CubeDataSource, DuckDbDataSource, ExcelDataSource, GoogleBigQueryDataSource, GoogleDriveDataSource,
    GoogleSheetsDataSource, HttpAnalysisServicesDataSource, JsonDataSource, LocalFileDataSource, MariaDbDataSource, MicrosoftAnalysisServicesDataSource,
    MicrosoftAzureAnalysisServicesDataSource, MicrosoftAzureSqlServerDataSource, MicrosoftAzureSynapseAnalyticsDataSource, MicrosoftOneDriveDataSource,
    MicrosoftSqlServerDataSource, MongoDbDataSource, MySqlDataSource, ODataDataSource, OracleDataSource, PostgreSqlDataSource,
    RestDataSource, SnowflakeDataSource, SqliteDataSource, WebServiceDataSource
} from "../../Data/DataSources";
import {
    AmazonAthenaDataSourceItem, AmazonRedshiftDataSourceItem, AmazonS3DataSourceItem, AzureCosmosDbDataSourceItem, ClickHouseDataSourceItem,
    CubeDataSourceItem, DuckDbDataSourceItem, GoogleBigQueryDataSourceItem, GoogleSheetsDataSourceItem, MariaDbDataSourceItem,
    MicrosoftAnalysisServicesDataSourceItem, MicrosoftAzureAnalysisServicesDataSourceItem, MicrosoftAzureSqlServerDataSourceItem,
    MicrosoftAzureSynapseAnalyticsDataSourceItem, MicrosoftSqlServerDataSourceItem, MongoDbDataSourceItem, MySqlDataSourceItem,
    ODataDataSourceItem, OracleDataSourceItem, PostgreSqlDataSourceItem, RestDataSourceItem, SnowflakeDataSourceItem, SqliteDataSourceItem,
    WebServiceDataSourceItem
} from "../../Data/DataSourceItems";
import { RdashDocument } from "../../RdashDocument";
import { TabularDataDefinition } from "../../Visualizations/DataDefinitions/TabularDataDefinition";
import { IField } from "../../Visualizations/Interfaces/IField";
import { CloneUtility } from "../Utilities/CloneUtility";

type Constructor<T> = abstract new (...args: any[]) => T;

const dataSourceTypes: Partial<Record<string, Constructor<DataSource>>> = {
    [DataSourceProvider.AmazonAthena]: AmazonAthenaDataSource,
    [DataSourceProvider.AmazonRedshift]: AmazonRedshiftDataSource,
    [DataSourceProvider.AmazonS3]: AmazonS3DataSource,
    [DataSourceProvider.AzureCosmosDB]: AzureCosmosDbDataSource,
    [DataSourceProvider.ClickHouse]: ClickHouseDataSource,
    [DataSourceProvider.CSV]: CsvDataSource,
    [DataSourceProvider.Cube]: CubeDataSource,
    [DataSourceProvider.DuckDB]: DuckDbDataSource,
    [DataSourceProvider.GoogleBigQuery]: GoogleBigQueryDataSource,
    [DataSourceProvider.GoogleDrive]: GoogleDriveDataSource,
    [DataSourceProvider.GoogleSheets]: GoogleSheetsDataSource,
    [DataSourceProvider.JSON]: JsonDataSource,
    [DataSourceProvider.LocalFile]: LocalFileDataSource,
    [DataSourceProvider.MariaDB]: MariaDbDataSource,
    [DataSourceProvider.MicrosoftAnalysisServices]: MicrosoftAnalysisServicesDataSource,
    [DataSourceProvider.MicrosoftAzureAnalysisServices]: MicrosoftAzureAnalysisServicesDataSource,
    [DataSourceProvider.MicrosoftAzureSqlServer]: MicrosoftAzureSqlServerDataSource,
    [DataSourceProvider.MicrosoftAzureSynapseAnalytics]: MicrosoftAzureSynapseAnalyticsDataSource,
    [DataSourceProvider.MicrosoftExcel]: ExcelDataSource,
    [DataSourceProvider.MicrosoftOneDrive]: MicrosoftOneDriveDataSource,
    [DataSourceProvider.MicrosoftSqlServer]: MicrosoftSqlServerDataSource,
    [DataSourceProvider.MongoDB]: MongoDbDataSource,
    [DataSourceProvider.MySQL]: MySqlDataSource,
    [DataSourceProvider.OData]: ODataDataSource,
    [DataSourceProvider.Oracle]: OracleDataSource,
    [DataSourceProvider.PostgreSQL]: PostgreSqlDataSource,
    [DataSourceProvider.REST]: RestDataSource,
    [DataSourceProvider.Snowflake]: SnowflakeDataSource,
    [DataSourceProvider.SQLite]: SqliteDataSource,
    [DataSourceProvider.WebService]: WebServiceDataSource,
};

const dataSourceItemTypes: Partial<Record<string, Constructor<DataSourceItem>>> = {
    [DataSourceProvider.AmazonAthena]: AmazonAthenaDataSourceItem,
    [DataSourceProvider.AmazonRedshift]: AmazonRedshiftDataSourceItem,
    [DataSourceProvider.AmazonS3]: AmazonS3DataSourceItem,
    [DataSourceProvider.AzureCosmosDB]: AzureCosmosDbDataSourceItem,
    [DataSourceProvider.ClickHouse]: ClickHouseDataSourceItem,
    [DataSourceProvider.Cube]: CubeDataSourceItem,
    [DataSourceProvider.DuckDB]: DuckDbDataSourceItem,
    [DataSourceProvider.GoogleBigQuery]: GoogleBigQueryDataSourceItem,
    [DataSourceProvider.GoogleSheets]: GoogleSheetsDataSourceItem,
    [DataSourceProvider.MariaDB]: MariaDbDataSourceItem,
    [DataSourceProvider.MicrosoftAnalysisServices]: MicrosoftAnalysisServicesDataSourceItem,
    [DataSourceProvider.MicrosoftAzureAnalysisServices]: MicrosoftAzureAnalysisServicesDataSourceItem,
    [DataSourceProvider.MicrosoftAzureSqlServer]: MicrosoftAzureSqlServerDataSourceItem,
    [DataSourceProvider.MicrosoftAzureSynapseAnalytics]: MicrosoftAzureSynapseAnalyticsDataSourceItem,
    [DataSourceProvider.MicrosoftSqlServer]: MicrosoftSqlServerDataSourceItem,
    [DataSourceProvider.MongoDB]: MongoDbDataSourceItem,
    [DataSourceProvider.MySQL]: MySqlDataSourceItem,
    [DataSourceProvider.OData]: ODataDataSourceItem,
    [DataSourceProvider.Oracle]: OracleDataSourceItem,
    [DataSourceProvider.PostgreSQL]: PostgreSqlDataSourceItem,
    [DataSourceProvider.Snowflake]: SnowflakeDataSourceItem,
    [DataSourceProvider.SQLite]: SqliteDataSourceItem,
    [DataSourceProvider.WebService]: WebServiceDataSourceItem,
};

// Items that the library writes as a wrapper around a resource item, keyed by the resource item's provider.
const resourceItemTypes: Partial<Record<string, Constructor<DataSourceItem>>> = {
    [DataSourceProvider.AmazonS3]: AmazonS3DataSourceItem,
    [DataSourceProvider.REST]: RestDataSourceItem,
    [DataSourceProvider.WebService]: WebServiceDataSourceItem,
};

/**
 * Gives a loaded document the connector classes Reveal picks from each data source's Provider, and gives each
 * visualization's data source item the fields and joined tables its visualizations declare, so a loaded item can build new
 * visualizations.
 * The objects keep their state as read from the file, so saving them writes the same JSON.
 */
export class LoadedDataSourceTypes {

    static apply(document: RdashDocument): void {
        const dataSources = new Map<string, DataSource>();
        for (const dataSource of document.dataSources) {
            if (!dataSource) continue;
            const type = this.dataSourceType(dataSource);
            if (type) Object.setPrototypeOf(dataSource, type.prototype);
            dataSources.set(dataSource.id, dataSource);
        }
        const providers = new Map([...dataSources].map(([id, dataSource]) => [id, dataSource.provider]));

        const fields = this.declaredFields(document);

        for (const visualization of document.visualizations) {
            const dataDefinition = visualization.dataDefinition;
            const item = dataDefinition?.dataSourceItem;
            if (!item) continue;

            const wrapperType = item.resourceItem && resourceItemTypes[providers.get(item.resourceItem.dataSourceId ?? "") ?? ""];
            const type = wrapperType ?? dataSourceItemTypes[providers.get(item.dataSourceId ?? "") ?? ""];
            if (type) Object.setPrototypeOf(item, type.prototype);
            if (wrapperType) this.bindWrapperDataSources(item, dataSources);

            // Reveal keeps joins per visualization, and names each visualization's tables on its own (the first one is
            // always "A"), so an item takes only its own visualization's joins and joined fields; its other fields are the
            // union of every visualization using it. Each loaded visualization has its own item object.
            const ownTabular = dataDefinition instanceof TabularDataDefinition ? dataDefinition : undefined;
            const joinedFields = (ownTabular?.fields ?? []).filter(field => !!field && this.isJoinedField(field));
            const declared = [...(fields.get(this.itemKey(item)) ?? []), ...joinedFields];
            if (declared.length) {
                // Assigned to the backing field, because the setter of some items rewrites their parameters from the fields.
                (item as unknown as { _fields: IField[] })._fields = declared.map(field => this.fieldIdentity(field));
            }
            (item as unknown as { joinTables: JoinTable[] }).joinTables = this.declaredJoins(ownTabular);
        }
    }

    /**
     * Binds an imported wrapper item (REST, web service or Amazon S3) to the target document's data sources, which the
     * import copied apart from the item, so changes made to the item after the import are saved.
     */
    static bindImportedItem(item: DataSourceItem, document: RdashDocument): void {
        if (!Object.values(resourceItemTypes).some(type => type && item instanceof type)) return;

        const dataSources = new Map(document.dataSources.filter(dataSource => !!dataSource).map(dataSource => [dataSource.id, dataSource]));
        this.bindWrapperDataSources(item, dataSources);
    }

    // A wrapper item reads and updates its data source (what reads the data) and its resource data source (headers, URL,
    // authentication), as one the library creates does, so they are bound to the document's own data sources. A data
    // source the document doesn't have is left as it is.
    private static bindWrapperDataSources(item: DataSourceItem, dataSources: Map<string, DataSource>): void {
        const backing = item as unknown as { _dataSource: DataSource | null };
        // Assigned to the backing field, because the setter of some items sets the resource data source instead.
        backing._dataSource = dataSources.get(item.dataSourceId ?? "") ?? backing._dataSource;

        const resource = dataSources.get(item.resourceItem?.dataSourceId ?? "");
        if (resource && item.resourceItem) {
            item.resourceItemDataSource = resource;
            item.resourceItem.dataSource = resource;
        }
    }

    private static dataSourceType(dataSource: DataSource): Constructor<DataSource> | undefined {
        if (dataSource.provider === DataSourceProvider.MicrosoftAnalysisServices && dataSource.properties?.["Mode"] === "HTTP") {
            return HttpAnalysisServicesDataSource;
        }
        return dataSourceTypes[dataSource.provider];
    }

    // The union by field name of the fields of the item itself (not of a joined table) that the visualizations declare for
    // each item, the first declaration winning.
    private static declaredFields(document: RdashDocument): Map<string, IField[]> {
        const fields = new Map<string, IField[]>();
        for (const visualization of document.visualizations) {
            const dataDefinition = visualization.dataDefinition;
            if (!(dataDefinition instanceof TabularDataDefinition) || !dataDefinition.dataSourceItem) continue;

            const key = this.itemKey(dataDefinition.dataSourceItem);
            const itemFields = fields.get(key) ?? [];
            for (const field of dataDefinition.fields ?? []) {
                if (field && !this.isJoinedField(field) && !itemFields.some(existing => existing.fieldName === field.fieldName)) {
                    itemFields.push(field);
                }
            }
            fields.set(key, itemFields);
        }
        return fields;
    }

    // The tables a visualization joins to its item, as it declares them: a visualization built from the item writes the same
    // AdditionalTables, with the joined fields' filters and the joined data's transposition.
    private static declaredJoins(dataDefinition: TabularDataDefinition | undefined): JoinTable[] {
        const joins: JoinTable[] = [];
        for (const table of dataDefinition?.additionalTables ?? []) {
            const joined = table?.dataDefinition;
            if (!table?.alias || !(joined instanceof TabularDataDefinition) || !joined.dataSourceItem) continue;
            joins.push({
                alias: table.alias,
                joinConditions: CloneUtility.clone(table.joinConditions ?? []),
                dataSourceItem: joined.dataSourceItem,
                fields: CloneUtility.clone((joined.fields ?? []).filter(field => !!field)),
                dataDefinition: joined,
            });
        }
        return joins;
    }

    private static isJoinedField(field: IField): boolean {
        return !!(field as IField & Record<string, any>)["tableAlias"];
    }

    // A new field with only what identifies the field in the data, so a visualization's own state (label, filter,
    // formatting, sorting) doesn't reach visualizations built from the item.
    private static fieldIdentity(field: IField): IField {
        const identity = new (field.constructor as new (fieldName: string) => IField)(field.fieldName) as IField & Record<string, any>;
        const source = field as IField & Record<string, any>;
        identity["dataType"] = source["dataType"];
        identity.isCalculated = field.isCalculated;
        identity.expression = field.expression;
        identity["tableAlias"] = source["tableAlias"];
        return identity;
    }

    private static itemKey(item: DataSourceItem): string {
        return JSON.stringify([item.dataSourceId, item.id]);
    }
}
