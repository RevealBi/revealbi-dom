import { describe, expect, it } from "vitest";
import { DataSource, DataSourceItem, ImageVisualization } from "../index";
import { ResourceDataDefinition } from "./DataDefinitions/ResourceDataDefinition";

describe("VisualizationBase data definition", () => {
    it("uses a resource data definition for an asset data source item", () => {
        const dataSourceItem = new DataSourceItem("Logo", new DataSource());
        dataSourceItem.hasTabularData = false;
        dataSourceItem.hasAsset = true;

        const visualization = new ImageVisualization("Logo", dataSourceItem);

        expect(visualization.dataDefinition).toBeInstanceOf(ResourceDataDefinition);
        expect(visualization.dataDefinition.dataSourceItem).toBe(dataSourceItem);
    });
});
