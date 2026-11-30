import { describe, expect, it } from "vitest";
import {
    MicrosoftAnalysisServicesDataSource, MicrosoftAnalysisServicesDataSourceItem, MicrosoftAzureAnalysisServicesDataSource,
    MicrosoftAzureAnalysisServicesDataSourceItem, PivotVisualization, RdashDocument,
    GridVisualization, MicrosoftSqlServerDataSource, MicrosoftSqlServerDataSourceItem, TextField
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

    it("writes the data source once when the document is serialized twice", () => {
        const dataSource = new MicrosoftAnalysisServicesDataSource("SSAS");
        dataSource.id = "ssas";
        const document = new RdashDocument("Sales");
        document.visualizations.push(new PivotVisualization("Pivot", new MicrosoftAnalysisServicesDataSourceItem("Sales", dataSource)));

        document.toJson();
        const json: any = document.toJson();

        expect(json.DataSources.map((ds: any) => ds.Id)).toEqual(["ssas"]);
    });

    it("keeps a data source already added to the document by hand instead of writing it twice", () => {
        const dataSource = new MicrosoftAnalysisServicesDataSource("SSAS");
        dataSource.id = "ssas";
        const document = new RdashDocument("Sales");
        document.dataSources = [dataSource];
        document.visualizations.push(new PivotVisualization("Pivot", new MicrosoftAnalysisServicesDataSourceItem("Sales", dataSource)));

        const json: any = document.toJson();

        expect(json.DataSources.map((ds: any) => ds.Id)).toEqual(["ssas"]);
    });
});

describe("data sources written for tabular visualizations", () => {
    const sqlServer = () => {
        const dataSource = new MicrosoftSqlServerDataSource();
        dataSource.id = "db";
        const item = new MicrosoftSqlServerDataSourceItem("Orders", "orders", dataSource);
        item.fields = [new TextField("region")];
        return { dataSource, item };
    };

    it("writes the data source once when the document is serialized twice", () => {
        const { item } = sqlServer();
        const document = new RdashDocument("Sales");
        document.visualizations.push(new GridVisualization("Grid", item).setColumns("region"));

        document.toJson();
        const json: any = document.toJson();

        expect(json.DataSources.map((ds: any) => ds.Id)).toEqual(["db"]);
    });

    it("keeps a data source already added to the document by hand instead of writing it twice", () => {
        const { dataSource, item } = sqlServer();
        const document = new RdashDocument("Sales");
        document.dataSources = [dataSource];
        document.visualizations.push(new GridVisualization("Grid", item).setColumns("region"));

        const json: any = document.toJson();

        expect(json.DataSources.map((ds: any) => ds.Id)).toEqual(["db"]);
    });
});
