import { DateDataField } from "../../../Visualizations/Primitives/DateDataField";
import { NumberDataField } from "../../../Visualizations/Primitives/NumberDataField";
import { TextDataField } from "../../../Visualizations/Primitives/TextDataField";
import { SchemaTypeNames } from "../../Constants/SchemaTypeNames";

/** Returns undefined for an unknown field type, so the field is skipped as Reveal does, instead of failing the dashboard. */
export function dataFieldConverter(json: any) {
    const dataFieldType = json["_type"];
    switch (dataFieldType) {
        case SchemaTypeNames.SummarizationDateFieldType:
            return DateDataField;
        case SchemaTypeNames.SummarizationRegularFieldType:
            return TextDataField;
        case SchemaTypeNames.SummarizationValueFieldType:
            return NumberDataField;
        default:
            return undefined;
    }
}