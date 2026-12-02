import { describe, expect, it } from "vitest";
import { GridVisualization, NumberField, RdashDocument, RestDataSource, RestDataSourceItem, TextField } from "../../index";

const url = "https://example.com/sales.json";

const restDataSource = () => {
    const rest = new RestDataSource("Sales API");
    rest.id = "rest";
    return rest;
};

const save = (item: RestDataSourceItem): any => {
    item.id = "sales";
    item.fields = [new TextField("Region"), new NumberField("Total")];
    const document = new RdashDocument("Sales");
    const grid = new GridVisualization("Grid", item).setColumns("Region", "Total");
    grid.id = "grid";
    document.visualizations.push(grid);
    const json: any = document.toJson();
    const dataSourceItem = json.Widgets[0].DataSpec.DataSourceItem;
    const provider = (id: string) => json.DataSources.find((dataSource: any) => dataSource.Id === id)?.Provider;
    return { json, dataSourceItem, provider };
};

describe("RestDataSourceItem data source", () => {
    it("keeps the JSON wrapper when the data source is assigned after construction", () => {
        const item = new RestDataSourceItem("Sales", url);
        item.dataSource = restDataSource();
        const { dataSourceItem, provider } = save(item);

        expect(provider(dataSourceItem.DataSourceId)).toBe("JSON");
        expect(dataSourceItem.ResourceItem.DataSourceId).toBe("rest");
        expect(provider(dataSourceItem.ResourceItem.DataSourceId)).toBe("REST");
    });

    it("writes the same dashboard whether the data source is assigned or passed to the constructor", () => {
        const assigned = new RestDataSourceItem("Sales", url);
        assigned.dataSource = restDataSource();
        const constructed = new RestDataSourceItem("Sales", url, restDataSource());
        const assignedJson = save(assigned).json;
        const constructedJson = save(constructed).json;

        const jsonDataSourceId = (json: any) => json.Widgets[0].DataSpec.DataSourceItem.DataSourceId;
        expect(JSON.stringify(assignedJson).split(jsonDataSourceId(assignedJson)).join("json"))
            .toBe(JSON.stringify(constructedJson).split(jsonDataSourceId(constructedJson)).join("json"));
    });

    it.each([
        ["CSV", (item: RestDataSourceItem) => item.useCsv(), "CSVLOCALFILEPROVIDER"],
        ["Excel", (item: RestDataSourceItem) => item.useExcel(), "EXCELLOCALFILEPROVIDER"],
    ])("still reads the response as %s after the data source is assigned", (_format, useFormat, itemProvider) => {
        const item = new RestDataSourceItem("Sales", url);
        item.dataSource = restDataSource();
        useFormat(item);
        const { dataSourceItem, provider } = save(item);

        expect(provider(dataSourceItem.DataSourceId)).toBe(itemProvider);
        expect(provider(dataSourceItem.ResourceItem.DataSourceId)).toBe("REST");
        expect(dataSourceItem.ResourceItem.DataSourceId).toBe("rest");
    });
});
