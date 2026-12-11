import { describe, expect, it } from "vitest";
import {
    AmazonAthenaDataSource, AmazonAthenaDataSourceItem, AmazonS3DataSource, AmazonS3DataSourceItem, DataSource, DataSourceItem,
    GoogleBigQueryDataSource, GoogleBigQueryDataSourceItem, GoogleDriveDataSource, GoogleDriveDataSourceItem, GoogleSheetsDataSourceItem,
    GridVisualization, JsonConvert, LocalFileDataSourceItem, MicrosoftOneDriveDataSource, MicrosoftOneDriveDataSourceItem, MongoDbDataSourceItem,
    NumberField, ODataDataSource, RdashDocument, WebServiceDataSource, WebServiceDataSourceItem
} from "../../index";

const wire = (value: object): any => JsonConvert.serializeObject(value);

// Saves a dashboard with one grid on the item, as Reveal reads it.
const save = (item: DataSourceItem): any => {
    item.fields = [new NumberField("Amount")];
    const document = new RdashDocument("Connectors");
    document.visualizations.push(new GridVisualization("Grid", item).setColumns("Amount"));
    const json: any = document.toJson();
    const dataSpec = json.Widgets[0].DataSpec;
    const dataSourceOf = (id: string) => json.DataSources.find((ds: any) => ds.Id === id);
    return {
        item: dataSpec.DataSourceItem,
        dataSource: dataSourceOf(dataSpec.DataSourceItem.DataSourceId),
        resourceItem: dataSpec.DataSourceItem.ResourceItem,
        resourceDataSource: dataSpec.DataSourceItem.ResourceItem && dataSourceOf(dataSpec.DataSourceItem.ResourceItem.DataSourceId),
    };
};

describe("connector keys and structure Reveal reads", () => {
    it("writes the Amazon Athena data source keys in camel case", () => {
        const dataSource = new AmazonAthenaDataSource("Athena");
        dataSource.dataCatalog = "AwsDataCatalog";
        dataSource.region = "us-east-1";
        dataSource.workgroup = "primary";
        dataSource.outputLocation = "s3://bucket/out";
        const item = new AmazonAthenaDataSourceItem("Orders", dataSource);
        item.table = "orders";

        expect(save(item).dataSource.Properties).toEqual({
            dataCatalog: "AwsDataCatalog", region: "us-east-1", workgroup: "primary", outputLocation: "s3://bucket/out"
        });
    });

    it("writes the Google BigQuery data source and item keys Reveal reads", () => {
        const dataSource = new GoogleBigQueryDataSource("BigQuery");
        dataSource.projectId = "project";
        const item = new GoogleBigQueryDataSourceItem("Orders", dataSource);
        item.projectId = "project";
        item.dataSetId = "sales";
        item.table = "orders";

        const saved = save(item);
        expect(saved.dataSource.Properties).toEqual({ projectId: "project" });
        expect(saved.item.Properties).toEqual({ projectId: "project", datasetId: "sales", tableId: "orders" });
        expect(item.table).toBe("orders");
    });

    it("writes the MongoDB collection as Table", () => {
        const item = new MongoDbDataSourceItem("Orders", new DataSource("Mongo"));
        item.collection = "orders";

        expect(save(item).item.Properties).toEqual({ Table: "orders", ServerAggregation: true });
        expect(item.collection).toBe("orders");
    });

    it("writes the OData data source keys Reveal reads", () => {
        const dataSource = new ODataDataSource("OData");
        dataSource.url = "https://example.com/odata";
        dataSource.useAnonymousAuthentication = true;
        dataSource.usePreemptiveAuthentication = true;

        expect(wire(dataSource).Properties).toEqual({
            Url: "https://example.com/odata", _rpUseAnonymousAuthentication: true, _rpUsePreemptiveAuthentication: true
        });
    });

    it("writes a web service item as a JSON item wrapping a WEBSERVICE resource item", () => {
        const dataSource = new WebServiceDataSource("Web service");
        dataSource.useAnonymousAuthentication = true;
        const item = new WebServiceDataSourceItem("Orders", "https://example.com/orders.json", dataSource);

        const saved = save(item);
        expect(saved.dataSource.Provider).toBe("JSON");
        expect(saved.resourceItem.Properties).toEqual({ Url: "https://example.com/orders.json" });
        expect(saved.resourceDataSource.Id).toBe(dataSource.id);
        expect(saved.resourceDataSource.Provider).toBe("WEBSERVICE");
        expect(saved.resourceDataSource.Properties).toEqual({ Url: "https://example.com/orders.json", _rpUseAnonymousAuthentication: true });
        expect(item.url).toBe("https://example.com/orders.json");
    });

    it("saves web service settings made after the item is built", () => {
        const dataSource = new WebServiceDataSource("Web service");
        const item = new WebServiceDataSourceItem("Orders", "https://example.com/orders.json", dataSource);
        dataSource.useAnonymousAuthentication = true;

        expect(save(item).resourceDataSource.Properties).toEqual({ Url: "https://example.com/orders.json", _rpUseAnonymousAuthentication: true });
    });

    it("keeps the JSON wrapper when a web service item's data source is assigned after construction", () => {
        const dataSource = new WebServiceDataSource("Web service");
        dataSource.useAnonymousAuthentication = true;
        const item = new WebServiceDataSourceItem("Orders", "https://example.com/orders.json");
        item.dataSource = dataSource;

        const saved = save(item);
        expect(saved.dataSource.Provider).toBe("JSON");
        expect(saved.resourceItem.DataSourceId).toBe(dataSource.id);
        expect(saved.resourceDataSource.Provider).toBe("WEBSERVICE");
        expect(saved.resourceDataSource.Properties).toEqual({ Url: "https://example.com/orders.json", _rpUseAnonymousAuthentication: true });
    });

    it("writes a Google Sheets item wrapping a Google Drive resource item with the spreadsheet id", () => {
        const item = new GoogleSheetsDataSourceItem("Orders", "spreadsheet-id");
        item.sheet = "Sheet1";
        item.firstRowContainsLabels = true;

        const saved = save(item);
        expect(saved.dataSource.Provider).toBe("GOOGLESHEETLOCALFILEPROVIDER");
        expect(saved.item.Properties).toEqual({ Sheet: "Sheet1" });
        expect(saved.item.Parameters).toEqual({ TITLES_IN_FIRST_ROW: true });
        expect(saved.resourceItem.Properties).toEqual({ Identifier: "spreadsheet-id" });
        expect(saved.resourceDataSource.Provider).toBe("GOOGLEDRIVEPROVIDER");
        expect(item.identifier).toBe("spreadsheet-id");
        expect(item.firstRowContainsLabels).toBe(true);
    });

    it("writes an Amazon S3 item as a file item wrapping an AMAZON_S3 resource item", () => {
        const dataSource = new AmazonS3DataSource("S3");
        dataSource.accountId = "123456789012";
        dataSource.region = "us-east-1";
        const item = new AmazonS3DataSourceItem("Orders", dataSource);
        item.bucketName = "bucket";
        item.key = "sales/orders.json";

        const saved = save(item);
        expect(saved.dataSource.Provider).toBe("JSON");
        expect(saved.item.Parameters.config.columnsConfig).toEqual([{ key: "Amount", type: 1 }]);
        expect(saved.resourceItem.Properties).toEqual({ bucketName: "bucket", key: "sales/orders.json" });
        expect(saved.resourceDataSource.Id).toBe(dataSource.id);
        expect(saved.resourceDataSource.Provider).toBe("AMAZON_S3");
        expect(saved.resourceDataSource.Properties).toEqual({ awsAccountId: "123456789012", region: "us-east-1" });
    });

    it("keeps the JSON wrapper when an Amazon S3 item's data source is assigned after construction", () => {
        const dataSource = new AmazonS3DataSource("S3");
        dataSource.region = "us-east-1";
        const item = new AmazonS3DataSourceItem("Orders", new AmazonS3DataSource("Other"));
        item.key = "sales/orders.json";
        item.dataSource = dataSource;

        const saved = save(item);
        expect(saved.dataSource.Provider).toBe("JSON");
        expect(saved.resourceItem.Properties).toEqual({ key: "sales/orders.json" });
        expect(saved.resourceItem.DataSourceId).toBe(dataSource.id);
        expect(saved.resourceDataSource.Provider).toBe("AMAZON_S3");
        expect(saved.resourceDataSource.Properties).toEqual({ region: "us-east-1" });
    });

    it("wraps an Amazon S3 CSV or Excel file in a CSV or Excel item", () => {
        const csv = new AmazonS3DataSourceItem("Orders", new AmazonS3DataSource("S3"));
        csv.useCsv();
        const savedCsv = save(csv);
        expect(savedCsv.dataSource.Provider).toBe("CSVLOCALFILEPROVIDER");
        expect(savedCsv.item.Parameters.config).toBeUndefined();

        const excel = new AmazonS3DataSourceItem("Orders", new AmazonS3DataSource("S3"));
        excel.useExcel("Sheet1");
        const saved = save(excel);
        expect(saved.dataSource.Provider).toBe("EXCELLOCALFILEPROVIDER");
        expect(saved.item.Properties).toEqual({ Sheet: "Sheet1" });
        expect(saved.resourceDataSource.Provider).toBe("AMAZON_S3");
    });

    it("writes a local file item as a file item wrapping a LOCALFILE resource item with the file's local URI", () => {
        const saved = save(new LocalFileDataSourceItem("HR", "Samples/HR.xlsx"));
        expect(saved.dataSource.Id).toBe("__EXCEL");
        expect(saved.dataSource.Provider).toBe("EXCELLOCALFILEPROVIDER");
        expect(saved.item.Parameters).toEqual({});
        expect(saved.resourceItem.Id).toBe(saved.item.Id);
        expect(saved.resourceItem.DataSourceId).toBe("__LOCAL");
        expect(saved.resourceItem.HasTabularData).toBe(false);
        expect(saved.resourceItem.HasAsset).toBe(true);
        expect(saved.resourceItem.Properties).toEqual({ URI: "local:/Samples/HR.xlsx" });
        expect(saved.resourceDataSource.Provider).toBe("LOCALFILE");
    });

    it.each([
        ["Orders.xlsx", "EXCELLOCALFILEPROVIDER"],
        ["Orders.XLS", "EXCELLOCALFILEPROVIDER"],
        ["Orders.csv", "CSVLOCALFILEPROVIDER"],
        ["Orders.json", "JSON"],
        ["Orders", "JSON"],
    ])("reads the local file %s with the provider %s its extension implies", (path, provider) => {
        expect(save(new LocalFileDataSourceItem("Orders", path)).dataSource.Provider).toBe(provider);
    });

    it.each([
        ["Orders.csv", "local:/Orders.csv"],
        ["/Orders.csv", "local:/Orders.csv"],
        ["local:/Orders.csv", "local:/Orders.csv"],
    ])("writes the local file path %s as %s", (path, uri) => {
        const item = new LocalFileDataSourceItem("Orders", path);
        expect(item.path).toBe(uri);
        expect(save(item).resourceItem.Properties).toEqual({ URI: uri });
    });

    it("switches a local file item between Excel, CSV and JSON", () => {
        const item = new LocalFileDataSourceItem("Orders", "Orders.xlsx");
        item.useExcel("Sheet1");
        item.useCsv();
        const csv = save(item);
        expect(csv.dataSource.Provider).toBe("CSVLOCALFILEPROVIDER");
        expect(csv.item.Properties).toEqual({});

        item.useJson();
        const json = save(item);
        expect(json.dataSource.Provider).toBe("JSON");
        expect(json.item.Parameters.config.columnsConfig).toEqual([{ key: "Amount", type: 1 }]);

        item.useExcel("Sheet1");
        const excel = save(item);
        expect(excel.dataSource.Provider).toBe("EXCELLOCALFILEPROVIDER");
        expect(excel.item.Properties).toEqual({ Sheet: "Sheet1" });
        expect(excel.item.Parameters.config).toBeUndefined();
    });

    it.each([
        ["Google Drive", () => new GoogleDriveDataSource("Drive"), GoogleDriveDataSourceItem, "GOOGLEDRIVEPROVIDER"],
        ["OneDrive", () => new MicrosoftOneDriveDataSource("OneDrive"), MicrosoftOneDriveDataSourceItem, "ONEDRIVEPROVIDER"],
    ] as const)("writes a %s item as a file item wrapping a resource item with the file's id", (_, dataSource, ItemType, provider) => {
        const drive = dataSource();
        const item = new ItemType("Orders", "file-id", drive);

        const json = save(item);
        expect(json.dataSource.Provider).toBe("JSON");
        expect(json.item.Parameters.config.columnsConfig).toEqual([{ key: "Amount", type: 1 }]);
        expect(json.resourceItem.Properties).toEqual({ Identifier: "file-id" });
        expect(json.resourceItem.HasAsset).toBe(true);
        expect(json.resourceDataSource.Id).toBe(drive.id);
        expect(json.resourceDataSource.Provider).toBe(provider);
        expect(item.identifier).toBe("file-id");

        item.useExcel("Sheet1");
        const excel = save(item);
        expect(excel.dataSource.Provider).toBe("EXCELLOCALFILEPROVIDER");
        expect(excel.item.Properties).toEqual({ Sheet: "Sheet1" });

        item.useCsv();
        expect(save(item).dataSource.Provider).toBe("CSVLOCALFILEPROVIDER");
    });

    it.each([
        ["Google Drive", GoogleDriveDataSourceItem, "GOOGLEDRIVEPROVIDER"],
        ["OneDrive", MicrosoftOneDriveDataSourceItem, "ONEDRIVEPROVIDER"],
    ] as const)("creates the %s data source of an item built without one, and keeps the wrapper when one is assigned", (_, ItemType, provider) => {
        const item = new ItemType("Orders", "file-id");
        const created = save(item).resourceDataSource;
        expect(created.Provider).toBe(provider);
        expect(created.Description).toBe("Orders");

        const assigned = new DataSource("Drive");
        item.dataSource = assigned;
        const saved = save(item);
        expect(saved.dataSource.Provider).toBe("JSON");
        expect(saved.resourceItem.DataSourceId).toBe(assigned.id);
        expect(saved.resourceDataSource.Provider).toBe(provider);
    });

    it("reads the keys older versions wrote, and replaces them when set", () => {
        const json = { _type: "DataSourceType", Id: "athena", Provider: "AMAZON_ATHENA", Description: "Athena", Subtitle: "", Properties: { Region: "us-east-1" } };
        const dataSource = JsonConvert.deserializeObject(json, AmazonAthenaDataSource);
        expect(dataSource.region).toBe("us-east-1");

        dataSource.region = "eu-west-1";
        expect(wire(dataSource).Properties).toEqual({ region: "eu-west-1" });
    });

    it.each([
        ["Athena dataCatalog", () => new AmazonAthenaDataSource(), "dataCatalog", "DataCatalog", "dataCatalog", "properties"],
        ["Athena workgroup", () => new AmazonAthenaDataSource(), "workgroup", "Workgroup", "workgroup", "properties"],
        ["Athena outputLocation", () => new AmazonAthenaDataSource(), "outputLocation", "OutputLocation", "outputLocation", "properties"],
        ["BigQuery data source projectId", () => new GoogleBigQueryDataSource(), "projectId", "ProjectId", "projectId", "properties"],
        ["BigQuery item projectId", () => new GoogleBigQueryDataSourceItem("Orders", new DataSource()), "projectId", "ProjectId", "projectId", "properties"],
        ["BigQuery item dataSetId", () => new GoogleBigQueryDataSourceItem("Orders", new DataSource()), "dataSetId", "DataSetId", "datasetId", "properties"],
        ["BigQuery item table", () => new GoogleBigQueryDataSourceItem("Orders", new DataSource()), "table", "Table", "tableId", "properties"],
        ["MongoDB collection", () => new MongoDbDataSourceItem("Orders", new DataSource()), "collection", "Collection", "Table", "properties"],
        ["web service url", () => new WebServiceDataSource(), "url", "URL", "Url", "properties"],
        ["web service anonymous authentication", () => new WebServiceDataSource(), "useAnonymousAuthentication", "UseAnonymousAuthentication", "_rpUseAnonymousAuthentication", "properties"],
        ["OData preemptive authentication", () => new ODataDataSource(), "usePreemptiveAuthentication", "UsePreemptiveAuthentication", "_rpUsePreemptiveAuthentication", "properties"],
        ["S3 accountId", () => new AmazonS3DataSource(), "accountId", "AccountId", "awsAccountId", "properties"],
        ["S3 region", () => new AmazonS3DataSource(), "region", "Region", "region", "properties"],
        ["Google Sheets first row labels", () => new GoogleSheetsDataSourceItem("Orders", "id"), "firstRowContainsLabels", "FirstRowContainsLabels", "TITLES_IN_FIRST_ROW", "parameters"],
    ])("reads the old %s key and replaces it when set", (_, create, property, oldKey, newKey, newRecord) => {
        const target: any = create();
        target.properties[oldKey] = "old";
        expect(target[property]).toBe("old");

        target[property] = "new";
        expect(target.properties[oldKey]).toBeUndefined();
        expect(target[newRecord][newKey]).toBe("new");
        expect(target[property]).toBe("new");
    });
});
