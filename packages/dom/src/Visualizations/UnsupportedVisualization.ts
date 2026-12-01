import { VisualizationFilter } from "../Filters";
import { ChartType } from "./Enums";
import { IDataDefinition } from "./Interfaces/IDataDefinition";
import { IVisualization } from "./Interfaces/IVisualization";

/**
 * A visualization of a loaded dashboard that the library can't read, such as a kind of visualization or a setting it
 * doesn't support. It keeps the visualization's JSON as it was read and saves it back unchanged, so the rest of the
 * dashboard can still be loaded, edited and saved. Its position, size and title can be changed; its data can't.
 */
export class UnsupportedVisualization implements IVisualization {
    /**
     * Creates an `UnsupportedVisualization` from the JSON of a visualization the library couldn't read.
     * @param json The visualization's JSON, as read from Dashboard.json.
     * @param reason Why the library couldn't read it.
     */
    constructor(json: Record<string, any> = {}, reason = "") {
        this.json = json;
        this.reason = reason;
    }

    /**
     * Gets the visualization's JSON, which is saved as it is.
     */
    readonly json: Record<string, any>;

    /**
     * Gets why the library couldn't read the visualization.
     */
    readonly reason: string;

    get id(): string { return this.json["Id"]; }
    set id(value: string) { this.json["Id"] = value; }

    get title(): string | undefined { return this.json["Title"]; }
    set title(value: string | undefined) { this.json["Title"] = value; }

    get description(): string | undefined { return this.json["Description"]; }
    set description(value: string | undefined) { this.json["Description"] = value; }

    get backgroundColor(): string | undefined { return this.json["CustomBackgroundColor"]; }
    set backgroundColor(value: string | undefined) { this.json["CustomBackgroundColor"] = value; }

    get isTitleVisible(): boolean { return this.json["IsTitleVisible"]; }
    set isTitleVisible(value: boolean) { this.json["IsTitleVisible"] = value; }

    get columnSpan(): number { return this.json["ColumnSpan"]; }
    set columnSpan(value: number) { this.json["ColumnSpan"] = value; }

    get rowSpan(): number { return this.json["RowSpan"]; }
    set rowSpan(value: number) { this.json["RowSpan"] = value; }

    get chartType(): ChartType { return ChartType.Unknown; }

    // The library doesn't model the data of a visualization it can't read.
    get dataDefinition(): IDataDefinition { return undefined as unknown as IDataDefinition; }

    get filters(): VisualizationFilter[] { return []; }
    set filters(value: VisualizationFilter[]) { /* kept as read */ }

    get filterBindings() { return undefined; }
}
