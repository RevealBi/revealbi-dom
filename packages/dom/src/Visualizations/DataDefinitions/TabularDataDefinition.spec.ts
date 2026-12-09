import { describe, expect, it } from "vitest";
import { DataSourceItem, GridVisualization, NumberField, RdashDocument, TextField } from "../../index";

const documentWithGrid = (): any => {
    const dataSourceItem = new DataSourceItem("Sales");
    dataSourceItem.fields = [new TextField("Country"), new NumberField("Sales")];
    const document = new RdashDocument("Widgets");
    document.visualizations.push(new GridVisualization("Sales", dataSourceItem).setColumns("Country", "Sales"));
    return document.toJson();
};

describe("widget field list sorting", () => {
    it("sorts a new widget's field list ascending", () => {
        expect(documentWithGrid().Widgets[0].DataSpec.FieldListSorting).toBe("Asc");
    });

    it.each(["None", "Asc", "Desc"])("keeps a widget's %s field list sorting through load and save", fieldListSorting => {
        const json = documentWithGrid();
        json.Widgets[0].DataSpec.FieldListSorting = fieldListSorting;

        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

        expect(saved.Widgets[0].DataSpec.FieldListSorting).toBe(fieldListSorting);
    });

    it("reads a widget's missing field list sorting as None, like Reveal", () => {
        const json = documentWithGrid();
        delete json.Widgets[0].DataSpec.FieldListSorting;

        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

        expect(saved.Widgets[0].DataSpec.FieldListSorting).toBe("None");
    });

    it.each([null, "Foo", "asc", 1, {}])("reads a widget's unknown field list sorting %s as None, like Reveal", fieldListSorting => {
        const json = documentWithGrid();
        json.Widgets[0].DataSpec.FieldListSorting = fieldListSorting;

        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

        expect(saved.Widgets[0].DataSpec.FieldListSorting).toBe("None");
    });
});

describe("field IsHidden", () => {
    it.each(["Fields", "TransposedFields"])("is not kept on %s through load and save, because Reveal ignores it", list => {
        const json = documentWithGrid();
        json.Widgets[0].DataSpec[list] = [
            { FieldName: "Country", FieldType: "String", IsCalculated: false, IsHidden: true },
            { FieldName: "Sales", FieldType: "Number", IsCalculated: false, IsHidden: false },
            { FieldName: "OrderedOn", FieldType: "Date", IsCalculated: false, IsHidden: true },
            { FieldName: "ShippedAt", FieldType: "DateTime", IsCalculated: false, IsHidden: true },
            { FieldName: "OpensAt", FieldType: "Time", IsCalculated: false, IsHidden: true }
        ];

        const saved: any = RdashDocument.loadFromJson(JSON.stringify(json)).toJson();

        const fields = saved.Widgets[0].DataSpec[list];
        expect(fields.map((field: any) => field.FieldName)).toEqual(["Country", "Sales", "OrderedOn", "ShippedAt", "OpensAt"]);
        fields.forEach((field: any) => expect(field).not.toHaveProperty("IsHidden"));
    });
});
