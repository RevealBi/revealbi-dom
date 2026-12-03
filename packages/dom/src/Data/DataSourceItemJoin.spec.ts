import { describe, expect, it } from "vitest";
import {
    DataSourceItem, GridVisualization, JoinCondition, MicrosoftSqlServerDataSource, MicrosoftSqlServerDataSourceItem,
    NumberField, RdashDocument, TextField
} from "../index";

function sqlServer(id: string): MicrosoftSqlServerDataSource {
    const dataSource = new MicrosoftSqlServerDataSource("SQL");
    dataSource.id = id;
    return dataSource;
}

function ordersAndCustomers(customersDataSource?: MicrosoftSqlServerDataSource) {
    const dataSource = sqlServer("sql");
    const orders = new MicrosoftSqlServerDataSourceItem("Orders", "Orders", dataSource);
    orders.id = "orders";
    orders.fields = [new NumberField("OrderId"), new TextField("CustomerId")];
    const customers = new MicrosoftSqlServerDataSourceItem("Customers", "Customers", customersDataSource ?? dataSource);
    customers.id = "customers";
    customers.fields = [new TextField("CustomerId"), new TextField("CompanyName")];
    return { orders, customers };
}

function dataSpec(item: DataSourceItem, document = new RdashDocument("Join")): any {
    document.visualizations.push(new GridVisualization("Grid", item).setColumns(...item.fields.map(field => field.fieldName)));
    return (document.toJson() as any).Widgets[0].DataSpec;
}

describe("DataSourceItem.join", () => {
    it("writes the joined item as an additional table of the visualization, as Reveal.Sdk.Dom does", () => {
        const { orders, customers } = ordersAndCustomers();

        orders.join("C", "CustomerId", "CustomerId", customers);
        const spec = dataSpec(orders);

        expect(spec.AdditionalTables).toHaveLength(1);
        const table = spec.AdditionalTables[0];
        expect(table.Alias).toBe("C");
        expect(table.JoinConditions).toEqual([{ LeftFieldName: "[CustomerId]", RightFieldName: "C.[CustomerId]" }]);
        expect(table.DataSpec._type).toBe("TabularDataSpecType");
        expect(table.DataSpec.DataSourceItem.Id).toBe("customers");
        expect(table.DataSpec.DataSourceItem.DataSourceId).toBe("sql");
        expect(table.DataSpec.Fields.map((field: any) => field.FieldName)).toEqual(["CustomerId", "CompanyName"]);
    });

    it("adds the joined item's fields to the item, prefixed with the alias", () => {
        const { orders, customers } = ordersAndCustomers();

        orders.join("C", "CustomerId", "CustomerId", customers);
        const spec = dataSpec(orders);

        expect(orders.fields.map(field => field.fieldName)).toEqual(["OrderId", "CustomerId", "C.CustomerId", "C.CompanyName"]);
        expect(spec.Fields.map((field: any) => [field.FieldName, field.FieldLabel, field.TableAlias])).toEqual([
            ["OrderId", "OrderId", undefined],
            ["CustomerId", "CustomerId", undefined],
            ["C.CustomerId", "CustomerId", "C"],
            ["C.CompanyName", "CompanyName", "C"],
        ]);
        expect(customers.fields.map(field => field.fieldName)).toEqual(["CustomerId", "CompanyName"]);
    });

    it("joins on several conditions, and on the fields of a table joined before", () => {
        const { orders, customers } = ordersAndCustomers();
        const shippers = new MicrosoftSqlServerDataSourceItem("Shippers", "Shippers", orders.dataSource!);
        shippers.fields = [new TextField("ShipperName"), new TextField("CustomerId")];

        orders.join("C", "CustomerId", "CustomerId", customers);
        orders.join("S", [new JoinCondition("C.CustomerId", "[CustomerId]"), new JoinCondition("OrderId", "S.ShipperName")], shippers);
        const spec = dataSpec(orders);

        expect(spec.AdditionalTables.map((table: any) => table.Alias)).toEqual(["C", "S"]);
        expect(spec.AdditionalTables[1].JoinConditions).toEqual([
            { LeftFieldName: "C.[CustomerId]", RightFieldName: "S.[CustomerId]" },
            { LeftFieldName: "[OrderId]", RightFieldName: "S.[ShipperName]" },
        ]);
    });

    it.each([
        ["CustomerId", "[CustomerId]"],
        ["[CustomerId]", "[CustomerId]"],
        ["dim.CustKey", "[dim.CustKey]"],
        ["[dim.CustKey]", "[dim.CustKey]"],
        ["A.CustomerId", "A.[CustomerId]"],
        ["A.[CustomerId]", "A.[CustomerId]"],
        ["A.[dim.CustKey]", "A.[dim.CustKey]"],
        ["A.dim.CustKey", "A.[dim.CustKey]"],
    ])("writes the left field %s as %s", (leftFieldName, expected) => {
        const { orders, customers } = ordersAndCustomers();
        orders.join("A", "CustomerId", "CustomerId", new MicrosoftSqlServerDataSourceItem("Other", "Other", orders.dataSource!));

        orders.join("B", leftFieldName, "CustomerId", customers);

        expect(dataSpec(orders).AdditionalTables[1].JoinConditions[0].LeftFieldName).toBe(expected);
    });

    it.each([
        ["CustomerId", "B.[CustomerId]"],
        ["[CustomerId]", "B.[CustomerId]"],
        ["B.CustomerId", "B.[CustomerId]"],
        ["B.[CustomerId]", "B.[CustomerId]"],
        ["dim.CustKey", "B.[dim.CustKey]"],
        ["[dim.CustKey]", "B.[dim.CustKey]"],
        ["B.[dim.CustKey]", "B.[dim.CustKey]"],
        ["[B.CustomerId]", "B.[B.CustomerId]"],
    ])("writes the right field %s as %s", (rightFieldName, expected) => {
        const { orders, customers } = ordersAndCustomers();

        orders.join("B", "CustomerId", rightFieldName, customers);

        expect(dataSpec(orders).AdditionalTables[0].JoinConditions[0].RightFieldName).toBe(expected);
    });

    it("keeps an alias-qualified left field when the alias is not joined on this item, as in a loaded dashboard", () => {
        const { orders, customers } = ordersAndCustomers();

        orders.join("B", "A.[CustomerId]", "CustomerId", customers);

        expect(dataSpec(orders).AdditionalTables[0].JoinConditions[0].LeftFieldName).toBe("A.[CustomerId]");
    });

    it("writes an unbracketed left field whose prefix is not a joined alias as a field of this item", () => {
        const { orders, customers } = ordersAndCustomers();
        orders.join("A", "CustomerId", "CustomerId", new MicrosoftSqlServerDataSourceItem("Other", "Other", orders.dataSource!));

        orders.join("B", "X.name", "CustomerId", customers);

        expect(dataSpec(orders).AdditionalTables[1].JoinConditions[0].LeftFieldName).toBe("[X.name]");
    });

    it.each([
        ["A.B.[dim.CustKey]", "A.B.[dim.CustKey]"],
        ["A.B.CustKey", "A.B.[CustKey]"],
        ["A.CustKey", "A.[CustKey]"],
    ])("writes the left field %s as %s, matching the longest joined alias", (leftFieldName, expected) => {
        const { orders, customers } = ordersAndCustomers();
        orders.join("A", "CustomerId", "CustomerId", new MicrosoftSqlServerDataSourceItem("Other", "Other", orders.dataSource!));
        orders.join("A.B", "CustomerId", "CustomerId", new MicrosoftSqlServerDataSourceItem("Another", "Another", orders.dataSource!));

        orders.join("C", leftFieldName, "CustomerId", customers);

        expect(dataSpec(orders).AdditionalTables[2].JoinConditions[0].LeftFieldName).toBe(expected);
    });

    it.each(["A.[CustomerId]", "A.[dim.CustKey]"])("rejects the right field %s, qualified by another alias, and changes neither item", rightFieldName => {
        const { orders, customers } = ordersAndCustomers();

        expect(() => orders.join("B", "CustomerId", rightFieldName, customers)).toThrow(`Invalid right field name format: ${rightFieldName}`);
        expect(orders.processDataOnServer).toBe(true);
        expect(customers.processDataOnServer).toBe(true);
        expect(orders.fields.map(field => field.fieldName)).toEqual(["OrderId", "CustomerId"]);
    });

    it("turns off processing data on the server for both items, since Reveal joins the data", () => {
        const { orders, customers } = ordersAndCustomers();

        orders.join("C", "CustomerId", "CustomerId", customers);

        expect(orders.processDataOnServer).toBe(false);
        expect(customers.processDataOnServer).toBe(false);
    });

    it("writes the joined item's data source when it differs from the item's", () => {
        const { orders, customers } = ordersAndCustomers(sqlServer("crm"));

        orders.join("C", "CustomerId", "CustomerId", customers);
        const document = new RdashDocument("Join");
        dataSpec(orders, document);

        expect((document.toJson() as any).DataSources.map((dataSource: any) => dataSource.Id)).toEqual(["sql", "crm"]);
    });

    it("writes a table joined twice with the same alias once", () => {
        const { orders, customers } = ordersAndCustomers();

        orders.join("C", "CustomerId", "CustomerId", customers);
        orders.join("C", "CustomerId", "CustomerId", customers);

        const spec = dataSpec(orders);
        expect(spec.AdditionalTables).toHaveLength(1);
        expect(spec.Fields.map((field: any) => field.FieldName)).toEqual(["OrderId", "CustomerId", "C.CustomerId", "C.CompanyName"]);
    });

    it("keeps the join through a save and load", () => {
        const { orders, customers } = ordersAndCustomers();
        orders.join("C", "CustomerId", "CustomerId", customers);
        const document = new RdashDocument("Join");
        const saved = dataSpec(orders, document);

        const reloaded: any = RdashDocument.loadFromJson(document.toJsonString()).toJson();

        expect(reloaded.Widgets[0].DataSpec.AdditionalTables).toEqual(saved.AdditionalTables);
    });
});

describe("JoinCondition", () => {
    it("takes the left and right field names", () => {
        const condition = new JoinCondition("Left Field", "Right Field");

        expect(condition.leftFieldName).toBe("Left Field");
        expect(condition.rightFieldName).toBe("Right Field");
    });
});
