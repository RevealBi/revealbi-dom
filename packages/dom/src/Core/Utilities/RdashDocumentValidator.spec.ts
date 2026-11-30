import { describe, expect, it } from "vitest";
import {
    MicrosoftAnalysisServicesDataSource, MicrosoftAnalysisServicesDataSourceItem, MicrosoftAzureAnalysisServicesDataSource,
    MicrosoftAzureAnalysisServicesDataSourceItem, PivotVisualization, RdashDocument
} from "../../index";

describe("data sources written for XMLA visualizations", () => {
    it("writes the data source of an Analysis Services item, as for tabular items", () => {
        const dataSource = new MicrosoftAnalysisServicesDataSource("SSAS");
        dataSource.id = "ssas";
        const item = new MicrosoftAnalysisServicesDataSourceItem("Sales", dataSource);
        item.catalog = "AdventureWorks";
        item.cube = "Sales";
        const document = new RdashDocument("Sales");
        document.visualizations.push(new PivotVisualization("Pivot", item));

        const json: any = document.toJson();

        expect(json.Widgets[0].DataSpec.DataSourceItem.DataSourceId).toBe("ssas");
        expect(json.DataSources.map((ds: any) => ds.Id)).toEqual(["ssas"]);
        expect(json.DataSources[0].Provider).toBe("ANALYSISSERVICES");
    });

    it("writes the data source of an Azure Analysis Services item once, when several visualizations use it", () => {
        const dataSource = new MicrosoftAzureAnalysisServicesDataSource("Azure SSAS");
        dataSource.id = "azure-ssas";
        const item = new MicrosoftAzureAnalysisServicesDataSourceItem("Sales", dataSource);
        const document = new RdashDocument("Sales");
        document.visualizations.push(new PivotVisualization("First", item), new PivotVisualization("Second", item));

        const json: any = document.toJson();

        expect(json.DataSources.map((ds: any) => ds.Id)).toEqual(["azure-ssas"]);
    });
});
