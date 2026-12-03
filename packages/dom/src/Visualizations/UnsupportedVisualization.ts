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
     * @internal Only the library creates an `UnsupportedVisualization`, when it loads a visualization it can't read.
     */
    constructor(json: Record<string, any>, reason: string) {
        this.json = json;
        this.reason = reason;
    }

    /**
     * @internal Creates the `UnsupportedVisualization` for a loaded visualization the library couldn't read, and warns about it.
     */
    static fromJson(json: Record<string, any>, error: unknown): UnsupportedVisualization {
        const visualization = new UnsupportedVisualization(json, error instanceof Error ? error.message : String(error));
        console.warn(`Visualization "${visualization.title}" (${visualization.id}) is kept as it was read, because the library can't read it: ${visualization.reason}`);
        return visualization;
    }

    /**
     * @internal The visualization's JSON, which is saved as it is.
     */
    readonly json: Record<string, any>;

    /**
     * Gets why the library couldn't read the visualization.
     */
    readonly reason: string;

    /**
     * Gets or sets the visualization's ID.
     */
    get id(): string { return this.json["Id"]; }
    set id(value: string) { this.setString("Id", value); }

    /**
     * Gets or sets the visualization's title.
     */
    get title(): string | undefined { return this.json["Title"] ?? undefined; }
    set title(value: string | undefined) { this.setString("Title", value); }

    /**
     * Gets or sets the visualization's description.
     */
    get description(): string | undefined { return this.json["Description"] ?? undefined; }
    set description(value: string | undefined) { this.setString("Description", value); }

    /**
     * Gets or sets the visualization's background color.
     */
    get backgroundColor(): string | undefined { return this.json["CustomBackgroundColor"] ?? undefined; }
    set backgroundColor(value: string | undefined) { this.setString("CustomBackgroundColor", value); }

    /**
     * Gets or sets whether the visualization's title is shown. `true` when the JSON doesn't say.
     */
    get isTitleVisible(): boolean { return this.json["IsTitleVisible"] ?? true; }
    set isTitleVisible(value: boolean) { this.json["IsTitleVisible"] = value; }

    /**
     * Gets or sets the number of columns the visualization spans in the dashboard. `0` when the JSON doesn't say.
     */
    get columnSpan(): number { return this.json["ColumnSpan"] ?? 0; }
    set columnSpan(value: number) { this.json["ColumnSpan"] = value; }

    /**
     * Gets or sets the number of rows the visualization spans in the dashboard. `0` when the JSON doesn't say.
     */
    get rowSpan(): number { return this.json["RowSpan"] ?? 0; }
    set rowSpan(value: number) { this.json["RowSpan"] = value; }

    /**
     * Always `ChartType.Unknown`: the library doesn't know the kind of visualization.
     */
    get chartType(): ChartType { return ChartType.Unknown; }

    /**
     * Always `undefined`: the library doesn't model the data of a visualization it can't read.
     */
    get dataDefinition(): IDataDefinition { return undefined as unknown as IDataDefinition; }

    /**
     * Always empty: the visualization's filters are kept as they were read.
     */
    get filters(): VisualizationFilter[] { return []; }
    set filters(value: VisualizationFilter[]) { /* kept as read */ }

    /**
     * Always `undefined`: the visualization's filter bindings are kept as they were read.
     */
    get filterBindings() { return undefined; }

    // Leaves out a null or undefined value, as the other visualizations do when saved.
    private setString(name: string, value: string | null | undefined): void {
        if (value === null || value === undefined) {
            delete this.json[name];
        } else {
            this.json[name] = value;
        }
    }
}
