import { describe, expect, it } from "vitest";
import {
    AmazonS3DataSource, AmazonS3DataSourceItem, BarChartVisualization, ColumnChartVisualization, CsvDataSource, DashboardDataFilter, DataSource, DataSourceItem,
    DateField, GoogleDriveDataSource, GoogleDriveDataSourceItem, GoogleSheetsDataSource, GoogleSheetsDataSourceItem, GridVisualization, HeaderType,
    HttpAnalysisServicesDataSource, LocalFileDataSource, LocalFileDataSourceItem, MicrosoftOneDriveDataSource, MicrosoftOneDriveDataSourceItem,
    MicrosoftSqlServerDataSource, MicrosoftSqlServerDataSourceItem, NumberField, RdashDocument, RestDataSource, RestDataSourceItem, StringRuleType,
    TextField, TextFilter, WebServiceDataSource, WebServiceDataSourceItem
} from "../../index";

const itemOf = (document: RdashDocument, index: number): DataSourceItem => document.visualizations[index].dataDefinition.dataSourceItem!;
const fieldNames = (item: DataSourceItem) => item.fields.map(field => field.fieldName);

const sqlDocument = () => {
    const document = new RdashDocument("Orders");
    const dataSource = new MicrosoftSqlServerDataSource("SQL");
    dataSource.host = "db";
    dataSource.database = "Sales";
    const item = new MicrosoftSqlServerDataSourceItem("Orders", "orders", dataSource);
    item.fields = [new TextField("region"), new DateField("order_date"), new NumberField("total")];
    document.visualizations.push(new ColumnChartVisualization("c", item).setLabel("region").setValue("total"));
    return document;
};

describe("loading data sources and items", () => {
    it("creates the connector classes from the data source's Provider", () => {
        const loaded = RdashDocument.loadFromJson(sqlDocument().toJsonString());
        const item = itemOf(loaded, 0);

        expect(loaded.dataSources[0]).toBeInstanceOf(MicrosoftSqlServerDataSource);
        expect((loaded.dataSources[0] as MicrosoftSqlServerDataSource).host).toBe("db");
        expect(item).toBeInstanceOf(MicrosoftSqlServerDataSourceItem);
        expect((item as MicrosoftSqlServerDataSourceItem).table).toBe("orders");
    });

    it("creates the connector classes when loading an rdash file", async () => {
        const loaded = await RdashDocument.loadFromBuffer(await sqlDocument().toBlob().arrayBuffer());
        const item = itemOf(loaded, 0);

        expect(loaded.dataSources[0]).toBeInstanceOf(MicrosoftSqlServerDataSource);
        expect(item).toBeInstanceOf(MicrosoftSqlServerDataSourceItem);
        expect(fieldNames(item)).toEqual(["region", "order_date", "total"]);
    });

    it("gives a loaded item the fields its visualization declares, so it builds new visualizations", () => {
        const loaded = RdashDocument.loadFromJson(sqlDocument().toJsonString());
        const item = itemOf(loaded, 0);

        expect(fieldNames(item)).toEqual(["region", "order_date", "total"]);
        expect(item.fields[2]).toBeInstanceOf(NumberField);
        loaded.visualizations.push(new ColumnChartVisualization("c2", item).setLabel("region").setValue("total"));
        const saved: any = loaded.toJson();
        expect(saved.Widgets[1].DataSpec.Fields.map((field: any) => field.FieldName)).toEqual(["region", "order_date", "total"]);
    });

    it("gives an item the union by field name of the fields of every visualization using it, the first declaration winning", () => {
        const loaded = RdashDocument.loadFromJson(JSON.stringify(dashboard([
            widget("a", "orders", "sql", [field("Region", "String"), field("Total", "Number")]),
            widget("b", "orders", "sql", [field("Total", "String"), field("Date", "Date")]),
            widget("c", "customers", "sql", [field("Name", "String")]),
        ])));

        for (const index of [0, 1]) {
            const item = itemOf(loaded, index);
            expect(fieldNames(item)).toEqual(["Region", "Total", "Date"]);
            expect(item.fields[1]).toBeInstanceOf(NumberField);
        }
        expect(fieldNames(itemOf(loaded, 2))).toEqual(["Name"]);
        expect(itemOf(loaded, 0).fields[0]).not.toBe(itemOf(loaded, 1).fields[0]);
        expect(itemOf(loaded, 0).fields[0]).not.toBe((loaded.visualizations[0].dataDefinition as any).fields[0]);
    });

    it("gives an item only the identity of each field, so another visualization's label, filter and sorting don't reach new visualizations", () => {
        const labeled = { ...field("Region", "String"), FieldLabel: "Area", UserCaption: "Area", Sorting: "Asc",
            Filter: { _type: "StringFilterType", RuleType: "Contains", Value: "North" } };
        const calculated = { ...field("Margin", "Number"), IsCalculated: true, Expression: "[Total] * 0.2", FieldLabel: "Profit", UserCaption: "Profit" };
        const loaded = RdashDocument.loadFromJson(JSON.stringify(dashboard([
            widget("a", "orders", "sql", [labeled, field("Total", "Number"), calculated]),
            widget("b", "orders", "sql", [field("Region", "String"), field("Total", "Number")]),
        ])));

        loaded.visualizations.push(new ColumnChartVisualization("c", itemOf(loaded, 1)).setLabel("Region").setValue("Margin"));
        const fields: any[] = (loaded.toJson() as any).Widgets[2].DataSpec.Fields;
        const region = fields.find(json => json.FieldName === "Region");
        const margin = fields.find(json => json.FieldName === "Margin");

        expect(region.FieldLabel).toBe("Region");
        expect(region.Filter).toBeUndefined();
        expect(region.Sorting).toBe("None");
        expect(margin).toMatchObject({ FieldType: "Number", IsCalculated: true, Expression: "[Total] * 0.2", FieldLabel: "Margin" });
    });

    it("converts a loaded visualization to a grid with its own fields, not its item's", () => {
        const document = sqlDocument();
        const item = itemOf(document, 0);
        const other = new ColumnChartVisualization("other", item).setLabel("region").setValue("total");
        document.visualizations.push(other);
        const json: any = document.toJson();
        json.Widgets[0].DataSpec.Fields = json.Widgets[0].DataSpec.Fields.filter((field: any) => field.FieldName !== "order_date");
        Object.assign(json.Widgets[0].DataSpec.Fields[0], { Sorting: "Asc", Filter: { _type: "StringFilterType", RuleType: "Contains", Value: "North" } });
        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));

        loaded.visualizations.push(GridVisualization.from(loaded.visualizations[0])!);
        const fields: any[] = (loaded.toJson() as any).Widgets[2].DataSpec.Fields;

        expect(fieldNames(itemOf(loaded, 0))).toEqual(["region", "total", "order_date"]);
        expect(fields.map(field => field.FieldName)).toEqual(["region", "total"]);
        expect(fields[0].Filter).toMatchObject({ RuleType: "Contains", Value: "North" });
        expect(fields[0].Sorting).toBe("Asc");
    });

    it("keeps the base classes for a provider without a connector class", () => {
        const json = dashboard([widget("a", "orders", "sql", [field("Region", "String")])]);
        json.DataSources[0].Provider = "SOME_FUTURE_PROVIDER";
        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));

        expect(Object.getPrototypeOf(loaded.dataSources[0])).toBe(DataSource.prototype);
        expect(Object.getPrototypeOf(itemOf(loaded, 0))).toBe(DataSourceItem.prototype);
        expect(fieldNames(itemOf(loaded, 0))).toEqual(["Region"]);
    });

    it("gives a loaded item its joins, so a visualization added on it writes the same AdditionalTables", () => {
        const loaded = RdashDocument.loadFromJson(joinedDocument().toJsonString());
        const item = itemOf(loaded, 0);
        loaded.visualizations.push(new BarChartVisualization("Also by employee", item).setLabel("E.LastName").setValues("Freight"));

        const widgets = (loaded.toJson() as any).Widgets;
        expect(widgets[1].DataSpec.AdditionalTables).toEqual(widgets[0].DataSpec.AdditionalTables);
        expect(widgets[1].DataSpec.AdditionalTables.map((table: any) => table.Alias)).toEqual(["E"]);
    });

    it("gives an item only its own visualization's joins, as Reveal names each visualization's tables on its own", () => {
        const document = joinedDocument();
        const orders = itemOf(document, 0);
        const sameItem = () => {
            const item = new MicrosoftSqlServerDataSourceItem("Orders", "Orders", orders.dataSource!);
            item.id = orders.id;
            item.fields = [new NumberField("EmployeeID"), new NumberField("CustomerID"), new NumberField("Freight")];
            return item;
        };
        const unjoined = sameItem();
        unjoined.processDataOnServer = true;
        // Another table under the alias of the first visualization's, as the Reveal editor writes it.
        const byCustomer = sameItem();
        const customers = new MicrosoftSqlServerDataSourceItem("Customers", "Customers", orders.dataSource!);
        customers.fields = [new NumberField("CustomerID"), new TextField("CompanyName")];
        byCustomer.join("E", "CustomerID", "CustomerID", customers);
        document.visualizations.unshift(new ColumnChartVisualization("Unjoined", unjoined).setLabel("EmployeeID").setValues("Freight"));
        document.visualizations.push(new ColumnChartVisualization("By customer", byCustomer).setLabel("E.CompanyName").setValues("Freight"));
        const loaded = RdashDocument.loadFromJson(document.toJsonString());

        expect(fieldNames(itemOf(loaded, 0))).toEqual(["EmployeeID", "CustomerID", "Freight"]);
        expect(fieldNames(itemOf(loaded, 2))).toEqual(["EmployeeID", "CustomerID", "Freight", "E.CustomerID", "E.CompanyName"]);
        loaded.visualizations.push(new BarChartVisualization("Unjoined", itemOf(loaded, 0)).setLabel("EmployeeID").setValues("Freight"));
        loaded.visualizations.push(new BarChartVisualization("By customer", itemOf(loaded, 2)).setLabel("E.CompanyName").setValues("Freight"));

        const widgets = (loaded.toJson() as any).Widgets;
        expect(widgets[3].DataSpec.AdditionalTables).toEqual([]);
        expect(widgets[3].DataSpec.DataSourceItem.Properties.ServerAggregation).toBe(true);
        expect(widgets[4].DataSpec.AdditionalTables).toEqual(widgets[2].DataSpec.AdditionalTables);
        expect(widgets[4].DataSpec.AdditionalTables[0].DataSpec.DataSourceItem.Title).toBe("Customers");
    });

    it("keeps a joined table's field filters and transposition in a visualization added on the loaded item", () => {
        const document = joinedDocument();
        const joined = (document.visualizations[0].dataDefinition as any).additionalTables[0].dataDefinition;
        const filter = new TextFilter();
        filter.ruleType = StringRuleType.StartsWith;
        filter.value = "D";
        joined.fields[1].dataFilter = filter;
        joined.isTransposed = true;
        joined.transposedFields = [new TextField("LastName")];
        const loaded = RdashDocument.loadFromJson(document.toJsonString());
        loaded.visualizations.push(new BarChartVisualization("Also by employee", itemOf(loaded, 0)).setLabel("E.LastName").setValues("Freight"));

        const widgets = (loaded.toJson() as any).Widgets;
        const table = widgets[1].DataSpec.AdditionalTables[0].DataSpec;
        expect(widgets[1].DataSpec.AdditionalTables).toEqual(widgets[0].DataSpec.AdditionalTables);
        expect(table.IsTransposed).toBe(true);
        expect(table.TransposedFields.map((field: any) => field.FieldName)).toEqual(["LastName"]);
        expect(table.Fields[1].Filter.Value).toBe("D");
    });

    it("creates the HTTP Analysis Services data source from its mode", () => {
        const document = new RdashDocument("Cube");
        const dataSource = new HttpAnalysisServicesDataSource("SSAS");
        dataSource.url = "https://ssas.example.com";
        document.dataSources.push(dataSource);
        const loaded = RdashDocument.loadFromJson(document.toJsonString());

        expect(loaded.dataSources[0]).toBeInstanceOf(HttpAnalysisServicesDataSource);
        expect((loaded.dataSources[0] as HttpAnalysisServicesDataSource).url).toBe("https://ssas.example.com");
    });

    it("creates an item from its own data source's provider when its resource item isn't a wrapper the library writes", () => {
        const json = dashboard([widget("a", "sheet", "sheets", [field("Region", "String")])]);
        json.DataSources = [
            { _type: "DataSourceType", Id: "sheets", Provider: "GOOGLESHEETLOCALFILEPROVIDER", Description: "Sheets", Subtitle: "", Properties: {} },
            { _type: "DataSourceType", Id: "drive", Provider: "GOOGLEDRIVEPROVIDER", Description: "Drive", Subtitle: "", Properties: {} },
        ];
        json.Widgets[0].DataSpec.DataSourceItem.ResourceItem = { _type: "DataSourceItemType", Id: "sheet", Title: "sheet", DataSourceId: "drive", HasTabularData: true, HasAsset: false, Properties: { Identifier: "abc" }, Parameters: {} };
        const loaded = RdashDocument.loadFromJson(JSON.stringify(json));

        expect(itemOf(loaded, 0)).toBeInstanceOf(GoogleSheetsDataSourceItem);
        expect(loaded.dataSources[0]).toBeInstanceOf(GoogleSheetsDataSource);
        expect(loaded.dataSources[1]).toBeInstanceOf(GoogleDriveDataSource);
    });

    it("creates a REST item from its resource item's provider", () => {
        const loaded = RdashDocument.loadFromJson(restDocument().toJsonString());
        const item = itemOf(loaded, 0) as RestDataSourceItem;

        expect(item).toBeInstanceOf(RestDataSourceItem);
        expect(item.uri).toBe("https://example.com/sales.json");
        expect(Object.getPrototypeOf(item.resourceItem)).toBe(DataSourceItem.prototype);
        expect(loaded.dataSources.find(dataSource => dataSource.id === "rest")).toBeInstanceOf(RestDataSource);
        expect(fieldNames(item)).toEqual(["Region", "Total"]);
    });

    it("creates a web service item from its resource item's provider", () => {
        const loaded = RdashDocument.loadFromJson(webServiceDocument().toJsonString());
        const item = itemOf(loaded, 0) as WebServiceDataSourceItem;

        expect(item).toBeInstanceOf(WebServiceDataSourceItem);
        expect(item.url).toBe("https://example.com/sales.json");
        expect(loaded.dataSources.find(dataSource => dataSource.id === "web")).toBeInstanceOf(WebServiceDataSource);
        expect(fieldNames(item)).toEqual(["Region", "Total"]);
    });

    it("creates an Amazon S3 item from its resource item's provider", () => {
        const loaded = RdashDocument.loadFromJson(amazonS3Document().toJsonString());
        const item = itemOf(loaded, 0) as AmazonS3DataSourceItem;

        expect(item).toBeInstanceOf(AmazonS3DataSourceItem);
        expect(item.bucketName).toBe("sales");
        expect(item.key).toBe("sales.json");
        expect(loaded.dataSources.find(dataSource => dataSource.id === "s3")).toBeInstanceOf(AmazonS3DataSource);
        expect(fieldNames(item)).toEqual(["Region", "Total"]);
    });

    it("creates an Amazon S3 item that reads a CSV file from its resource item's provider", () => {
        const loaded = RdashDocument.loadFromJson(amazonS3Document(true).toJsonString());
        const item = itemOf(loaded, 0) as AmazonS3DataSourceItem;

        expect(loaded.dataSources.find(dataSource => dataSource.id === item.dataSourceId)).toBeInstanceOf(CsvDataSource);
        expect(item).toBeInstanceOf(AmazonS3DataSourceItem);
        expect(item.key).toBe("sales.csv");
    });

    it("rebuilds the column config of a loaded Amazon S3 JSON item when its fields change", () => {
        const loaded = RdashDocument.loadFromJson(amazonS3Document().toJsonString());
        const item = itemOf(loaded, 0) as AmazonS3DataSourceItem;

        item.fields = [new TextField("Country")];

        expect(item.dataSource).toBe(loaded.dataSources.find(dataSource => dataSource.id === item.dataSourceId));
        expect(item.parameters["config"].columnsConfig.map((column: any) => column.key)).toEqual(["Country"]);
    });

    it("updates the loaded resource data source of a REST or web service item, without adding data sources", () => {
        for (const document of [restDocument(), webServiceDocument()]) {
            const loaded = RdashDocument.loadFromJson(document.toJsonString());
            const item = itemOf(loaded, 0) as RestDataSourceItem;
            const resource = loaded.dataSources.find(dataSource => dataSource.id === item.resourceItem!.dataSourceId)!;

            item.isAnonymous = true;
            item.addHeader(HeaderType.Authorization, "Bearer token");
            item.uri = "https://example.com/other.json";
            item.useCsv();

            expect(item.resourceItemDataSource).toBe(resource);
            expect(resource.properties["_rpUseAnonymousAuthentication"]).toBe(true);
            expect(resource.properties["Headers"]).toEqual(["authorization=Bearer token"]);
            expect(resource.properties["Url"]).toBe("https://example.com/other.json");
            expect(resource.properties["Result-Type"]).toBe(".csv");

            // The loaded data sources, and the CSV one useCsv reads the data with: no other resource data source.
            const loadedIds = loaded.dataSources.map(dataSource => dataSource.id);
            const saved: any = loaded.toJson();
            expect(saved.DataSources.map((dataSource: any) => dataSource.Id).sort()).toEqual([...loadedIds, item.dataSourceId].sort());
        }
    });

    it("keeps changing the loaded resource data source of a REST or web service item whose data source is set to the same one", () => {
        for (const document of [restDocument(), webServiceDocument()]) {
            const loaded = RdashDocument.loadFromJson(document.toJsonString());
            const item = itemOf(loaded, 0) as RestDataSourceItem;
            const resource = item.resourceItemDataSource!;

            item.dataSource = resource;
            item.addHeader(HeaderType.Authorization, "Bearer token");

            expect(item.resourceItemDataSource).toBe(resource);
            const saved: any = loaded.toJson();
            const savedResource = saved.DataSources.find((dataSource: any) => dataSource.Id === resource.id);
            expect(savedResource.Properties["Headers"]).toEqual(["authorization=Bearer token"]);
        }
    });

    it("keeps a loaded REST data source that other visualizations and filters use when one item's data source is replaced", () => {
        const document = restDocument();
        const item = itemOf(document, 0);
        document.visualizations.push(new GridVisualization("Second grid", item).setColumns("Region"));
        document.filters.push(new DashboardDataFilter("Region", item));
        const loaded = RdashDocument.loadFromJson(document.toJsonString());

        const other = new RestDataSource("Other API");
        other.id = "rest-b";
        (itemOf(loaded, 0) as RestDataSourceItem).dataSource = other;

        const saved: any = loaded.toJson();
        const ids = saved.DataSources.map((dataSource: any) => dataSource.Id);
        expect(ids).toEqual(expect.arrayContaining(["rest", "rest-b"]));
        expect(saved.Widgets[0].DataSpec.DataSourceItem.ResourceItem.DataSourceId).toBe("rest-b");
        expect(saved.Widgets[1].DataSpec.DataSourceItem.ResourceItem.DataSourceId).toBe("rest");
        expect(saved.GlobalFilters[0].DataSpec.DataSourceItem.ResourceItem.DataSourceId).toBe("rest");
        expect(saved.DataSources.find((dataSource: any) => dataSource.Id === "rest").Description).toBe("Sales API");
    });

    it("saves changes made to an imported REST or web service item", () => {
        for (const document of [restDocument(), webServiceDocument()]) {
            const target = new RdashDocument("Target");
            target.import(RdashDocument.loadFromJson(document.toJsonString()));
            const item = itemOf(target, 0) as RestDataSourceItem;

            item.isAnonymous = true;
            item.addHeader(HeaderType.Authorization, "Bearer token");

            const saved: any = RdashDocument.loadFromJson(target.toJsonString()).toJson();
            const resource = saved.DataSources.find((dataSource: any) => dataSource.Id === item.resourceItem!.dataSourceId);
            expect(saved.DataSources).toHaveLength(2);
            expect(resource.Properties["_rpUseAnonymousAuthentication"]).toBe(true);
            expect(resource.Properties["Headers"]).toEqual(["authorization=Bearer token"]);
        }
    });

    it("rebuilds the column config of an imported Amazon S3 JSON item from the target document's data source", () => {
        const target = new RdashDocument("Target");
        target.import(RdashDocument.loadFromJson(amazonS3Document().toJsonString()));
        const item = itemOf(target, 0) as AmazonS3DataSourceItem;

        item.fields = [new TextField("Country")];

        expect(item.dataSource).toBe(target.dataSources.find(dataSource => dataSource.id === item.dataSourceId));
        expect(item.resourceItemDataSource).toBe(target.dataSources.find(dataSource => dataSource.id === item.resourceItem!.dataSourceId));
        expect(item.parameters["config"].columnsConfig.map((column: any) => column.key)).toEqual(["Country"]);
    });

    it("creates the local file and cloud storage data sources of file items, and saves them as they were read", () => {
        const document = new RdashDocument("Files");
        const items = [
            new LocalFileDataSourceItem("HR", "Samples/HR.xlsx"),
            new GoogleDriveDataSourceItem("Orders", "drive-file"),
            new MicrosoftOneDriveDataSourceItem("Sales", "onedrive-file"),
        ];
        for (const item of items) {
            item.fields = [new NumberField("Total")];
            document.visualizations.push(new GridVisualization(item.title!, item).setColumns("Total"));
        }
        const json = document.toJsonString();
        const loaded = RdashDocument.loadFromJson(json);

        const resourceDataSource = (index: number) =>
            loaded.dataSources.find(dataSource => dataSource.id === itemOf(loaded, index).resourceItem!.dataSourceId);
        expect(resourceDataSource(0)).toBeInstanceOf(LocalFileDataSource);
        expect(resourceDataSource(1)).toBeInstanceOf(GoogleDriveDataSource);
        expect(resourceDataSource(2)).toBeInstanceOf(MicrosoftOneDriveDataSource);
        expect(loaded.toJsonString()).toBe(json);
    });

    it("saves a loaded dashboard as it was read", () => {
        for (const document of [sqlDocument(), restDocument(), webServiceDocument(), amazonS3Document(), amazonS3Document(true), joinedDocument()]) {
            const json = document.toJsonString();
            expect(RdashDocument.loadFromJson(json).toJsonString()).toBe(json);
        }
    });

    it("imports a loaded REST, web service or Amazon S3 visualization without adding data sources", () => {
        const cases: [RdashDocument, string][] = [[restDocument(), "REST"], [webServiceDocument(), "WEBSERVICE"], [amazonS3Document(), "AMAZON_S3"]];
        for (const [document, provider] of cases) {
            const loaded = RdashDocument.loadFromJson(document.toJsonString());
            const target = new RdashDocument("Target");
            target.import(loaded);

            const saved: any = target.toJson();
            expect(saved.DataSources.map((dataSource: any) => dataSource.Provider).sort()).toEqual(["JSON", provider].sort());
            expect(saved.Widgets[0].DataSpec.DataSourceItem).toEqual((loaded.toJson() as any).Widgets[0].DataSpec.DataSourceItem);
        }
    });
});

function joinedDocument(): RdashDocument {
    const dataSource = new MicrosoftSqlServerDataSource("SQL");
    const orders = new MicrosoftSqlServerDataSourceItem("Orders", "Orders", dataSource);
    orders.fields = [new NumberField("EmployeeID"), new NumberField("Freight")];
    const employees = new MicrosoftSqlServerDataSourceItem("Employees", "Employees", dataSource);
    employees.fields = [new NumberField("EmployeeID"), new TextField("LastName")];
    orders.join("E", "EmployeeID", "EmployeeID", employees);
    const document = new RdashDocument("Orders");
    document.visualizations = [new ColumnChartVisualization("By employee", orders).setLabel("E.LastName").setValues("Freight")];
    return document;
}

function restDocument(): RdashDocument {
    const rest = new RestDataSource("Sales API");
    rest.id = "rest";
    const item = new RestDataSourceItem("Sales", "https://example.com/sales.json", rest);
    item.fields = [new TextField("Region"), new NumberField("Total")];
    const document = new RdashDocument("Sales");
    document.visualizations.push(new GridVisualization("Grid", item).setColumns("Region", "Total"));
    return document;
}

function webServiceDocument(): RdashDocument {
    const web = new WebServiceDataSource("Sales web service");
    web.id = "web";
    const item = new WebServiceDataSourceItem("Sales", "https://example.com/sales.json", web);
    item.fields = [new TextField("Region"), new NumberField("Total")];
    const document = new RdashDocument("Sales");
    document.visualizations.push(new GridVisualization("Grid", item).setColumns("Region", "Total"));
    return document;
}

function amazonS3Document(csv = false): RdashDocument {
    const s3 = new AmazonS3DataSource("Sales bucket");
    s3.id = "s3";
    const item = new AmazonS3DataSourceItem("Sales", s3);
    item.bucketName = "sales";
    item.key = csv ? "sales.csv" : "sales.json";
    if (csv) item.useCsv();
    item.fields = [new TextField("Region"), new NumberField("Total")];
    const document = new RdashDocument("Sales");
    document.visualizations.push(new GridVisualization("Grid", item).setColumns("Region", "Total"));
    return document;
}

function field(name: string, type: string) {
    return { FieldName: name, FieldType: type, IsCalculated: false };
}

function widget(id: string, itemId: string, dataSourceId: string, fields: object[]) {
    return {
        _type: "WidgetType", Id: id, Title: id, RowSpan: 10, ColumnSpan: 10, IsTitleVisible: true,
        DataSpec: {
            _type: "TabularDataSpecType", IsTransposed: false, Expiration: 1440, Bindings: { Bindings: [] },
            DataSourceItem: { _type: "DataSourceItemType", Id: itemId, Title: itemId, DataSourceId: dataSourceId, HasTabularData: true, HasAsset: false, Properties: { Table: itemId }, Parameters: {} },
            Fields: fields,
        },
        VisualizationDataSpec: { _type: "GridVisualizationDataSpecType", Columns: [{ _type: "TabularColumnSpecType", FieldName: (fields[0] as any).FieldName }] },
        VisualizationSettings: { _type: "GridVisualizationSettingsType", VisualizationType: "GRID" },
    };
}

function dashboard(widgets: object[]): any {
    return {
        Title: "Loaded", FormatVersion: 8, ThemeName: "rvDashboardMountainTheme", UseAutoLayout: true,
        DataSources: [{ _type: "DataSourceType", Id: "sql", Provider: "SQLSERVER", Description: "SQL", Subtitle: "", Properties: { Host: "db", Database: "Sales" } }],
        Widgets: widgets,
    };
}
