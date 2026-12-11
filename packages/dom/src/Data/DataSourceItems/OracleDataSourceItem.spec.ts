import { describe, expect, it } from "vitest";
import { DataSource, DataSourceItem, GridVisualization, NumberField, OracleDataSource, OracleDataSourceItem, RdashDocument } from "../../index";

// Saves a dashboard with one grid on the item and returns the item as written.
const save = (item: DataSourceItem): any => {
    item.fields = [new NumberField("EMPLOYEE_ID")];
    const document = new RdashDocument("Oracle");
    document.visualizations.push(new GridVisualization("Employees", item).setColumns("EMPLOYEE_ID"));
    return document.toJson();
};
const savedItem = (json: any) => json.Widgets[0].DataSpec.DataSourceItem;

describe("Oracle data source item", () => {
    it.each([
        ["an Oracle data source", new OracleDataSource("Oracle")],
        ["a plain data source", new DataSource("Oracle")],
    ])("processes data on the server by default on %s", (_, dataSource) => {
        const item = new OracleDataSourceItem("Employees", dataSource);
        item.table = "EMPLOYEES";

        expect(item.processDataOnServer).toBe(true);
        expect(savedItem(save(item)).Properties).toEqual({ Table: "EMPLOYEES", ServerAggregation: true });
    });

    it("writes ServerAggregation as false when turned off", () => {
        const item = new OracleDataSourceItem("Employees", new OracleDataSource("Oracle"));
        item.processDataOnServer = false;

        expect(savedItem(save(item)).Properties).toEqual({ ServerAggregation: false });
    });

    it("processes data on the client once joined", () => {
        const dataSource = new OracleDataSource("Oracle");
        const item = new OracleDataSourceItem("Employees", dataSource);
        const joined = new OracleDataSourceItem("Departments", dataSource);

        item.join("D", "DEPARTMENT_ID", "DEPARTMENT_ID", joined);

        expect(item.processDataOnServer).toBe(false);
        expect(joined.processDataOnServer).toBe(false);
    });

    it("keeps a loaded item's ServerAggregation as it was saved", () => {
        const json = save(new OracleDataSourceItem("Employees", new OracleDataSource("Oracle")));
        delete savedItem(json).Properties.ServerAggregation;
        const turnedOff = new OracleDataSourceItem("Employees", new OracleDataSource("Oracle"));
        turnedOff.processDataOnServer = false;

        const withoutKey = RdashDocument.loadFromJson(JSON.stringify(json));
        const withFalse = RdashDocument.loadFromJson(JSON.stringify(save(turnedOff)));

        expect(withoutKey.visualizations[0].dataDefinition.dataSourceItem).toBeInstanceOf(OracleDataSourceItem);
        expect(savedItem(withoutKey.toJson()).Properties).toEqual({});
        expect(savedItem(withFalse.toJson()).Properties).toEqual({ ServerAggregation: false });
    });
});
