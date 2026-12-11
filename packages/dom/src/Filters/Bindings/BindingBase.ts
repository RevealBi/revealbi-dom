import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { readUnmodeledJson } from "../../Core/Serialization/JsonConvert";
import { BindingOperatorType } from "./BindingOperatorType";

// The operators in the order @revealbi/dom 0.3.0 and earlier wrote them, as numbers.
const numberedOperators = [BindingOperatorType.Equals, BindingOperatorType.Contains, BindingOperatorType.Between];

export abstract class BindingBase {
    @JsonProperty("Operator")
    operator: BindingOperatorType = BindingOperatorType.Equals;

    private [readUnmodeledJson](json: Record<string, any>) {
        const operator = json["Operator"];
        if (typeof operator === "number" && numberedOperators[operator]) this.operator = numberedOperators[operator];
    }
}
