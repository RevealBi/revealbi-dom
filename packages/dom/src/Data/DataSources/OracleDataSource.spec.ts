import { describe, expect, it } from "vitest";
import { JsonConvert, OracleDataSource } from "../../index";

const wire = (value: object): any => JsonConvert.serializeObject(value);
const serverAggregationDefaults = { ServerAggregationDefault: true, ServerAggregationReadOnly: false };

describe("Oracle data source", () => {
    it("writes the service name as SERVICE_NAME, where Reveal reads it", () => {
        const dataSource = new OracleDataSource("Oracle");
        dataSource.service = "ORCLPDB1";

        expect(wire(dataSource).Properties).toEqual({ ...serverAggregationDefaults, SERVICE_NAME: "ORCLPDB1" });
        expect(dataSource.service).toBe("ORCLPDB1");
    });

    it("reads the Service key older versions wrote, and replaces it when set", () => {
        const json = { _type: "DataSourceType", Id: "oracle", Provider: "ORACLE", Description: "Oracle", Subtitle: "", Properties: { Service: "ORCLPDB1" } };
        const dataSource = JsonConvert.deserializeObject(json, OracleDataSource);
        expect(dataSource.service).toBe("ORCLPDB1");

        dataSource.service = "ORCLPDB2";
        expect(wire(dataSource).Properties).toEqual({ SERVICE_NAME: "ORCLPDB2" });
    });

    it("writes the SID as SID", () => {
        const dataSource = new OracleDataSource("Oracle");
        dataSource.sid = "ORCL";

        expect(wire(dataSource).Properties).toEqual({ ...serverAggregationDefaults, SID: "ORCL" });
    });

    it("processes data on the server by default, as Reveal's Oracle data source does", () => {
        const dataSource = new OracleDataSource("Oracle");

        expect(dataSource.processDataOnServerDefaultValue).toBe(true);
        expect(dataSource.processDataOnServerReadOnly).toBe(false);
        expect(wire(dataSource).Properties).toEqual(serverAggregationDefaults);
    });

    it("keeps a loaded data source's properties as they were saved", () => {
        const json = { _type: "DataSourceType", Id: "oracle", Provider: "ORACLE", Description: "Oracle", Subtitle: "", Properties: { Host: "db" } };
        const dataSource = JsonConvert.deserializeObject(json, OracleDataSource);

        expect(wire(dataSource).Properties).toEqual({ Host: "db" });
    });
});
