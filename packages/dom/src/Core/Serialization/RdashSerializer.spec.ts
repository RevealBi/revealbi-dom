import { describe, expect, it } from "vitest";
import { Zip, ZipPassThrough, strToU8, zipSync } from "fflate";
import { RdashDocument } from "../../index";

const dashboardJson = (title: string) => JSON.stringify({ Title: title, FormatVersion: 8, ThemeName: "rvDashboardMountainTheme", DataSources: [], Widgets: [] }, undefined, 4);

const zip = (files: Record<string, string>) => {
    const entries: Record<string, Uint8Array> = {};
    for (const [name, content] of Object.entries(files)) entries[name] = strToU8(content);
    return zipSync(entries);
};

// zipSync takes an object, so it can't write two entries with the same path.
const zipEntries = (entries: [string, string][]) => {
    const chunks: Uint8Array[] = [];
    const archive = new Zip((err, chunk) => chunks.push(chunk));
    for (const [name, content] of entries) {
        const file = new ZipPassThrough(name);
        archive.add(file);
        file.push(strToU8(content), true);
    }
    archive.end();
    const result = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }
    return result;
};

describe("loading Dashboard.json", () => {
    it("accepts trailing commas in objects and arrays", () => {
        const json = `{
            "Title": "Sales, \\"2024\\",]}",
            "Tags": "a,}",
            "DataSources": [],
            "Widgets": [ ],
            "GlobalFilters": [],
        }`;
        const withCommaInArray = `{ "Title": "Sales", "DataSources": [ { "_type": "DataSourceType", "Id": "ds", "Provider": "SQLSERVER", "Properties": { "Host": "db", }, }, ], }`;

        const document = RdashDocument.loadFromJson(json);
        expect(document.title).toBe('Sales, "2024",]}');
        expect(document.tags).toBe("a,}");
        const loaded = RdashDocument.loadFromJson(withCommaInArray);
        expect(loaded.dataSources.map(dataSource => dataSource.id)).toEqual(["ds"]);
        expect(loaded.dataSources[0].properties).toEqual({ Host: "db" });
    });

    it("still rejects JSON that is malformed in other ways", () => {
        expect(() => RdashDocument.loadFromJson(`{ "Title": "Sales" "Tags": "a" }`)).toThrow(SyntaxError);
        expect(() => RdashDocument.loadFromJson(`{ "Title": "Sales", , }`)).toThrow(SyntaxError);
    });

    it("loads a zip whose Dashboard.json has trailing commas", async () => {
        const document = await RdashDocument.loadFromBuffer(zip({ "Dashboard.json": `{ "Title": "Sales", "Widgets": [], }` }));
        expect(document.title).toBe("Sales");
    });

    it("finds Dashboard.json in a folder of the zip", async () => {
        const document = await RdashDocument.loadFromBuffer(zip({ "Sales/Dashboard.json": dashboardJson("Sales") }));
        expect(document.title).toBe("Sales");
        const fromBlob = await RdashDocument.load(new Blob([zip({ "Sales/Dashboard.json": dashboardJson("Sales") })]));
        expect(fromBlob.title).toBe("Sales");
    });

    it("finds Dashboard.json in a folder written with a backslash", async () => {
        // Windows PowerShell 5.1 Compress-Archive writes paths with backslashes.
        const document = await RdashDocument.loadFromBuffer(zip({ "Sales\\Dashboard.json": dashboardJson("Sales") }));
        expect(document.title).toBe("Sales");
    });

    it("takes the first entry named Dashboard.json", async () => {
        const document = await RdashDocument.loadFromBuffer(zip({
            "readme.txt": "not a dashboard",
            "Sales/MyDashboard.json": dashboardJson("Not this one"),
            "Sales/Dashboard.json": dashboardJson("First"),
            "Dashboard.json": dashboardJson("Second"),
        }));
        expect(document.title).toBe("First");
    });

    it("takes the first of two entries with the same path", async () => {
        const document = await RdashDocument.loadFromBuffer(zipEntries([["Dashboard.json", dashboardJson("First")], ["Dashboard.json", dashboardJson("Second")]]));
        expect(document.title).toBe("First");
    });

    it("still fails when no entry is named Dashboard.json", async () => {
        await expect(RdashDocument.loadFromBuffer(zip({ "Sales/MyDashboard.json": dashboardJson("Sales") })))
            .rejects.toThrow("Dashboard.json not found in the zip file");
    });
});
