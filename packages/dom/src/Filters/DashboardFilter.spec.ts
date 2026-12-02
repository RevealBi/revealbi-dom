import { describe, expect, it } from "vitest";
import {
    DashboardDataFilter,
    DashboardDateFilter,
    DashboardFilter,
    DashboardXmlaFilter,
    DataSourceItem,
    JsonConvert,
    MicrosoftAnalysisServicesDataSource,
    MicrosoftAnalysisServicesDataSourceItem,
    RdashDocument
} from "../index";

const wire = (value: object): any => JsonConvert.serializeObject(value);

const filterTypes: Array<[string, new () => DashboardFilter]> = [
    ["DateGlobalFilterType", DashboardDateFilter],
    ["TabularGlobalFilterType", DashboardDataFilter],
    ["XmlaGlobalFilterType", DashboardXmlaFilter]
];

describe("dashboard filter visibility", () => {
    it.each(filterTypes)("creates visible %s filters", (_, Type) => {
        const filter = new Type();
        expect(filter.isHidden).toBe(false);
        expect(wire(filter).IsHidden).toBe(false);
    });

    it.each(filterTypes)("writes and loads hidden %s filters", (typeName, Type) => {
        const filter = new Type();
        filter.isHidden = true;
        const json = wire(filter);
        expect(json).toMatchObject({ _type: typeName, IsHidden: true });
        expect(JsonConvert.deserializeObject(json, Type).isHidden).toBe(true);
    });

    it("keeps filters the editor hid through load and save", () => {
        const filters = [
            { _type: "DateGlobalFilterType", Id: "_date", Title: "Date Filter", IsHidden: false, RuleType: "AllTime", IncludeToday: true },
            { _type: "TabularGlobalFilterType", Id: "country", Title: "Country", IsHidden: true, SelectedFieldName: "Country", SelectedItems: [] },
            { _type: "XmlaGlobalFilterType", Id: "region", Title: "Region", IsHidden: true, HierarchyUniqueName: "[Geography].[Region]", SelectedItems: [] }
        ];
        const document = RdashDocument.loadFromJson(JSON.stringify({ Title: "Filters", FormatVersion: 9, GlobalFilters: filters }));
        expect(document.filters.map(filter => filter.isHidden)).toEqual([false, true, true]);
        const saved: any = document.toJson();
        expect(saved.GlobalFilters).toMatchObject(filters.map(({ _type, Id, IsHidden }) => ({ _type, Id, IsHidden })));
    });
});

describe("dashboard filter read-only", () => {
    it.each(filterTypes)("creates editable %s filters", (_, Type) => {
        const filter = new Type();
        expect(filter.isReadOnly).toBe(false);
        expect(wire(filter).IsReadOnly).toBe(false);
    });

    it.each(filterTypes)("writes and loads read-only %s filters", (typeName, Type) => {
        const filter = new Type();
        filter.isReadOnly = true;
        const json = wire(filter);
        expect(json).toMatchObject({ _type: typeName, IsReadOnly: true });
        expect(JsonConvert.deserializeObject(json, Type).isReadOnly).toBe(true);
    });

    it("keeps filters the editor made read-only through load and save", () => {
        const filters = [
            { _type: "DateGlobalFilterType", Id: "_date", Title: "Date Filter", IsReadOnly: false, RuleType: "AllTime", IncludeToday: true },
            { _type: "TabularGlobalFilterType", Id: "country", Title: "Country", IsReadOnly: true, SelectedFieldName: "Country", SelectedItems: [] },
            { _type: "XmlaGlobalFilterType", Id: "region", Title: "Region", IsReadOnly: true, HierarchyUniqueName: "[Geography].[Region]", SelectedItems: [] }
        ];
        const document = RdashDocument.loadFromJson(JSON.stringify({ Title: "Filters", FormatVersion: 9, GlobalFilters: filters }));
        expect(document.filters.map(filter => filter.isReadOnly)).toEqual([false, true, true]);
        const saved: any = document.toJson();
        expect(saved.GlobalFilters).toMatchObject(filters.map(({ _type, Id, IsReadOnly }) => ({ _type, Id, IsReadOnly })));
    });

    it("loads filters without IsReadOnly as editable", () => {
        const document = RdashDocument.loadFromJson(JSON.stringify({
            Title: "Filters", FormatVersion: 9,
            GlobalFilters: [{ _type: "TabularGlobalFilterType", Id: "country", Title: "Country", SelectedFieldName: "Country", SelectedItems: [] }]
        }));
        expect(document.filters[0].isReadOnly).toBe(false);
    });
});

describe("dashboard filter field list sorting", () => {
    const documentWithDataFilter = (): any => {
        const document = new RdashDocument("Filters");
        document.filters.push(new DashboardDataFilter("Country", new DataSourceItem("Sales")));
        return document.toJson();
    };

    it("sorts a new data filter's field list ascending", () => {
        const filter = new DashboardDataFilter();
        expect(wire(filter).DataSpec.FieldListSorting).toBe("Asc");
    });

    it.each(["None", "Asc", "Desc"])("keeps a data filter's %s field list sorting through load and save", fieldListSorting => {
        const json = documentWithDataFilter();
        json.GlobalFilters[0].DataSpec.FieldListSorting = fieldListSorting;

        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

        expect(saved.GlobalFilters[0].DataSpec.FieldListSorting).toBe(fieldListSorting);
    });

    it("reads a data filter's missing field list sorting as None, like Reveal", () => {
        const json = documentWithDataFilter();
        delete json.GlobalFilters[0].DataSpec.FieldListSorting;

        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

        expect(saved.GlobalFilters[0].DataSpec.FieldListSorting).toBe("None");
    });
});

describe("Analysis Services dashboard filter data source item", () => {
    // The cube the filter lists its members from, as the Reveal editor writes it (#92)
    const cube = {
        _type: "DataSourceItemType",
        Id: "ashttpItemId",
        Title: "Analysis Services HTTP DSItem",
        DataSourceId: "ashttpId",
        HasTabularData: false,
        Properties: { Catalog: "Adventure Works DW 2008R2", Cube: "Adventure Works" }
    };

    it("keeps the filter's data source item through load and save", () => {
        const filter = { _type: "XmlaGlobalFilterType", Id: "calendar", Title: "Date.Calendar", SelectedItems: [], DataSourceItem: cube, DimensionUniqueName: "[Date]", HierarchyUniqueName: "[Date].[Calendar]" };

        const saved: any = RdashDocument.loadFromJson(JSON.stringify({ Title: "Filters", FormatVersion: 9, GlobalFilters: [filter] })).toJson();

        expect(saved.GlobalFilters[0].DataSourceItem).toMatchObject(cube);
    });

    it("writes the data source item a filter is created with", () => {
        const item = new MicrosoftAnalysisServicesDataSourceItem("Adventure Works", new MicrosoftAnalysisServicesDataSource());
        item.catalog = "Adventure Works DW 2008R2";
        item.cube = "Adventure Works";

        const json = wire(new DashboardXmlaFilter(item));

        expect(json.DataSourceItem).toMatchObject({ Title: "Adventure Works", Properties: { Catalog: "Adventure Works DW 2008R2", Cube: "Adventure Works" } });
        expect(json).not.toHaveProperty("SataSourceItem");
    });
});
