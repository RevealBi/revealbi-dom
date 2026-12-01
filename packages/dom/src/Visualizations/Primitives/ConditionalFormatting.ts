import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { PrimitiveArray } from "../../Core/Serialization/Interfaces/PrimitiveArray";
import { BoundValueType } from "../Enums/BoundValueType";
import { Bound } from "./Bound";
import { ConditionalFormattingBand } from "./ConditionalFormattingBand";
import { ConditionalFormattingBase } from "./ConditionalFormattingBase";

export class ConditionalFormatting extends ConditionalFormattingBase<ConditionalFormattingBand>
{
    constructor() {
        super();
        this.minimum = new Bound();
        this.minimum.valueType = BoundValueType.LowestValue;
        
        this.maximum = new Bound();
        this.maximum.valueType = BoundValueType.HighestValue;
    }

    @JsonProperty("Minimum", { type: Bound })
    minimum: Bound;

    @JsonProperty("Maximum", { type: Bound })
    maximum: Bound;

    // The rules the Reveal editor writes instead of bands. Not modeled yet: kept as written.
    @JsonProperty("RuleInputType")
    private ruleInputType?: string;

    @JsonProperty("FormattingStyle")
    private formattingStyle?: string;

    @JsonProperty("Definitions", { type: PrimitiveArray })
    private definitions?: Record<string, any>[];

    // Reveal reads the bands instead of the rules when both are written.
    protected override writesBands(): boolean {
        return this.definitions === undefined;
    }

    protected createBand(): ConditionalFormattingBand {
        return new ConditionalFormattingBand();
    }
}