import { RdashDocument } from "../../RdashDocument";
import { JsonConvert } from "./JsonConvert";
import { RdashDocumentValidator } from "../Utilities/RdashDocumentValidator";
import { unzip, zipSync } from "fflate";
import { prepareModernDocument } from "./ModernDocumentWriter";
import { LoadedDataSourceTypes } from "./LoadedDataSourceTypes";
import { UnsupportedVisualization } from "../../Visualizations/UnsupportedVisualization";

export class RdashSerializer {
    static _rdashJsonFileName = "Dashboard.json";

    static deserialize(input: string | Record<string, any>): RdashDocument {
        const document = JsonConvert.deserializeObject(typeof input === "string" ? this.parseJson(input) : input, RdashDocument);
        LoadedDataSourceTypes.apply(document);
        return document;
    }

    // Reveal and Reveal.Sdk.Dom accept trailing commas in Dashboard.json, which JSON.parse rejects.
    private static parseJson(json: string): Record<string, any> {
        try {
            return JSON.parse(json);
        } catch (error) {
            try {
                return JSON.parse(this.removeTrailingCommas(json));
            } catch {
                throw error;
            }
        }
    }

    private static removeTrailingCommas(json: string): string {
        let result = "";
        let inString = false;
        for (let i = 0; i < json.length; i++) {
            const char = json[i];
            if (inString) {
                if (char === "\\") {
                    result += char + (json[++i] ?? "");
                    continue;
                }
                if (char === '"') inString = false;
            } else if (char === '"') {
                inString = true;
            } else if (char === ",") {
                let next = i + 1;
                while (next < json.length && /\s/.test(json[next])) next++;
                if (json[next] === "}" || json[next] === "]") continue;
            }
            result += char;
        }
        return result;
    }

    static serialize(document: RdashDocument): string {
        RdashDocumentValidator.validate(document);
        const json = JsonConvert.serializeObject(document);
        if (document.formatVersion >= 7) {
            prepareModernDocument(json, index => document.visualizations[index] instanceof UnsupportedVisualization);
        }
        return JSON.stringify(json, undefined, 4);
    }

    static toBlob(document: RdashDocument): Blob {
        document.savedWith = "Reveal.Sdk.DOM";
        const json = this.serialize(document);
        const uint8Array = new TextEncoder().encode(json);
        const files = {
            [this._rdashJsonFileName]: uint8Array
        };
        const zip = zipSync(files);
        return new Blob([zip], { type: "application/zip" });
    }

    static async blobToJson(blob: Blob): Promise<string> {
        try {
            const arrayBuffer = await blob.arrayBuffer();
            return await this.bufferToJson(arrayBuffer);
        } catch (error: any) {
            throw new Error('Error processing the blob: ' + error.message);
        }
    }

    static async bufferToJson(buffer: ArrayBuffer | Buffer): Promise<string> {
        const array = new Uint8Array(buffer);
        return await this.uint8ArrayToJson(array);
    }

    static async uint8ArrayToJson(array: Uint8Array): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            // Like Reveal.Sdk.Dom, take the first entry named Dashboard.json, in whatever folder of the zip it is.
            // Folders may be separated by "\" (Windows PowerShell 5.1 Compress-Archive writes them that way).
            let entryName: string | undefined;
            const filter = (file: { name: string }) => {
                if (entryName !== undefined || file.name.split(/[\\/]/).pop() !== this._rdashJsonFileName) return false;
                entryName = file.name;
                return true;
            };

            unzip(array, { filter }, (err, unzippedData) => {
                if (err) {
                    reject(err);
                    return;
                }

                const dashboardJsonU8 = entryName === undefined ? undefined : unzippedData[entryName];
                if (!dashboardJsonU8) {
                    reject(new Error(`${this._rdashJsonFileName} not found in the zip file`));
                    return;
                }

                const dashboardJson = new TextDecoder().decode(dashboardJsonU8);
                resolve(dashboardJson);
            });
        });
    }
}
