import { SchemaTypeNames } from "../../Core/Constants/SchemaTypeNames";
import { fieldsConverter } from "../../Core/Serialization/Converters/FieldsConverter";
import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { registerJsonFactory } from "../../Core/Serialization/JsonConstruction";
import { VisualizationFilter } from "../../Filters/VisualizationFilter";
import { SortingType } from "../Enums/SortingType";
import { IField } from "../Interfaces/IField";
import { AdditionalTable } from "../Primitives/AdditionalTable";
import { ServiceAdditionalTable } from "../Primitives/ServiceAdditionalTable";
import { SummarizationSpec } from "../Primitives/SummarizationSpec";
import { DataDefinitionBase } from "./DataDefinitionBase";

export class TabularDataDefinition extends DataDefinitionBase {
    
    constructor() {
        super();
        this.schemaTypeName = SchemaTypeNames.TabularDataSpecType;
    }

    @JsonProperty("IsTransposed")
    isTransposed: boolean = false;

    // A field's IsHidden is not kept on either list, on purpose. Reveal recomputes TransposedFields[].IsHidden
    // from the grid columns, and pivots and charts don't use it. On a transposed widget Reveal does filter Fields
    // by IsHidden before transposing, so a hidden row comes back after a load and save. The editor hides every
    // field in Fields, which works the same as hiding none, so only hand-written dashboards lose that, and the DOM
    // accepts it. See #73 and RevealBi/Reveal.Sdk.Dom#440.
    @JsonProperty("Fields", { converter: fieldsConverter })
    fields: IField[] = [];

    @JsonProperty("TransposedFields", { converter: fieldsConverter })
    transposedFields: IField[] = [];
    
    @JsonProperty("QuickFilters", { type: VisualizationFilter })
    quickFilters: VisualizationFilter[] = [];
    
    @JsonProperty("SummarizationSpec", { type: SummarizationSpec })
    summarizationSpec?: SummarizationSpec;

    @JsonProperty("AdditionalTables", { type: AdditionalTable })
    additionalTables: AdditionalTable[] = [];

    @JsonProperty("ServiceAdditionalTables", { type: ServiceAdditionalTable })
    serviceAdditionalTables: ServiceAdditionalTable[] = [];

    /**
     * Gets or sets the order of the field list the Reveal editor shows for this data. Asc by default.
     */
    @JsonProperty("FieldListSorting")
    get fieldListSorting(): SortingType { return this._fieldListSorting; }
    // Reveal reads anything but the exact names (null, numbers, other casing) as None.
    set fieldListSorting(value: SortingType) { this._fieldListSorting = Object.values(SortingType).includes(value) ? value : SortingType.None; }
    private _fieldListSorting: SortingType = SortingType.Asc;
    // Reveal reads a missing FieldListSorting as None, not as the Asc a new data spec starts with.
    static { registerJsonFactory(this, () => { const dataDefinition = new TabularDataDefinition(); dataDefinition.fieldListSorting = SortingType.None; return dataDefinition; }); }
}