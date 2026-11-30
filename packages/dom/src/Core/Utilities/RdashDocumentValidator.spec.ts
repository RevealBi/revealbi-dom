import { describe, expect, it } from "vitest";
import { DataSource, DataSourceItem, ImageVisualization, RdashDocument } from "../../index";
import { ResourceDataDefinition } from "../../Visualizations/DataDefinitions/ResourceDataDefinition";
import { DataSourceProvider } from "../Constants/DataSourceProvider";
import { RdashDocumentValidator } from "./RdashDocumentValidator";

describe("RdashDocumentValidator resource visualizations", () => {
    it("adds the data sources of a resource visualization", () => {
        const assetDataSource = new DataSource();
        assetDataSource.provider = DataSourceProvider.Asset;
        const webDataSource = new DataSource();
        webDataSource.provider = DataSourceProvider.WebService;
        const dataSourceItem = new DataSourceItem("Logo", assetDataSource);
        dataSourceItem.hasTabularData = false;
        dataSourceItem.hasAsset = true;
        dataSourceItem.resourceItemDataSource = webDataSource;
        dataSourceItem.resourceItem = new DataSourceItem();
        dataSourceItem.resourceItem.dataSourceId = webDataSource.id;

        const document = new RdashDocument("Logo");
        document.visualizations.push(new ImageVisualization("Logo", dataSourceItem));

        RdashDocumentValidator.validate(document);

        expect(document.dataSources).toHaveLength(2);
        expect(document.dataSources).toContain(assetDataSource);
        expect(document.dataSources).toContain(webDataSource);
    });

    it("throws when a resource visualization has no data source item", () => {
        const visualization = new ImageVisualization("Test", null as unknown as DataSourceItem);
        visualization.title = "Test Visualization";
        visualization.dataDefinition = new ResourceDataDefinition();
        const document = new RdashDocument("Test");
        document.visualizations.push(visualization);

        expect(() => RdashDocumentValidator.validate(document)).toThrow("DataSourceItem for visualization Test Visualization is null.");
    });
});
