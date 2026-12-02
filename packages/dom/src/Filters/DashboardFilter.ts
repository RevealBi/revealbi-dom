import { Guid } from "../Core/Guid";
import { SchemaType } from "../Core/SchemaType";
import { JsonProperty } from "../Core/Serialization/Decorators/JsonProperty";

export class DashboardFilter extends SchemaType {
    @JsonProperty("Id")
    id: string = Guid.newGuid();

    @JsonProperty("Title")
    title: string = "";

    @JsonProperty("IsHidden")
    isHidden: boolean = false;

    /**
     * Gets or sets whether the filter is read-only, so dashboard users can't change its selection.
     */
    @JsonProperty("IsReadOnly")
    isReadOnly: boolean = false;

    @JsonProperty("CrossFilteringSourceWidgetId") //todo: figure this out
    crossFilteringSourceWidgetId?: string;
}