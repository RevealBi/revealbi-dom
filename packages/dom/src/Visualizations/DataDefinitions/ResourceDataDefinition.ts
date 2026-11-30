import { SchemaTypeNames } from "../../Core/Constants/SchemaTypeNames";
import { DataDefinitionBase } from "./DataDefinitionBase";

export class ResourceDataDefinition extends DataDefinitionBase {
    constructor() {
        super();
        this.schemaTypeName = SchemaTypeNames.ResourceDataSpecType;
    }
}
