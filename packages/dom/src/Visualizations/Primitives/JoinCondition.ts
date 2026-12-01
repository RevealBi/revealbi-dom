import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";

/**
 * A pair of fields to join two data source items on. See DataSourceItem.join.
 */
export class JoinCondition
{
    constructor(leftFieldName?: string, rightFieldName?: string) {
        this.leftFieldName = leftFieldName;
        this.rightFieldName = rightFieldName;
    }

    @JsonProperty("LeftFieldName")
    leftFieldName?: string;
    @JsonProperty("RightFieldName")
    rightFieldName?: string;
}