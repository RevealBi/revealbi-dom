import { bandConverter } from "../../Core/Serialization/Converters/BandConverter";
import { JsonProperty } from "../../Core/Serialization/Decorators/JsonProperty";
import { BandColor } from "../Enums/BandColor";
import { Band } from "./Band";

export abstract class ConditionalFormattingBase<TBand extends Band> {

    constructor() {

        this.upperBand = this.createBand();
        this.middleBand = this.createBand();
        this.lowerBand = this.createBand();

        this.upperBand.color = BandColor.Green;
        this.upperBand.value = 80.0;
        this.middleBand.color = BandColor.Yellow;
        this.middleBand.value = 50.0;
        this.lowerBand.color = BandColor.Red;

        this.bandList = [this.upperBand, this.middleBand, this.lowerBand];
    }

    private bandList: TBand[];

    @JsonProperty("Bands", { converter: bandConverter})
    private get bands(): TBand[] | undefined {
        return this.writesBands() ? this.bandList : undefined;
    }
    private set bands(value: TBand[]) {
        this.bandList = value;
    }

    upperBand: TBand;
    middleBand: TBand;
    lowerBand: TBand;

    get valueComparisonType(): any {
        return this.bandList[0].valueComparisonType;
    }
    set valueComparisonType(value: any) {
        this.bandList.forEach((item) => (item.valueComparisonType = value));
    }

    protected abstract createBand() : TBand;

    /** Whether the bands are written to the dashboard. */
    protected writesBands(): boolean {
        return true;
    }
}