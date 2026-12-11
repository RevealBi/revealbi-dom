import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { ProcessDataSource } from "../ProcessDataSource";

export class OracleDataSource extends ProcessDataSource {
    constructor()
    constructor(title: string)
    constructor(title: string, subtitle: string)
    constructor(title: string = "", subtitle: string = "") {
        super(title, subtitle);
        this.provider = DataSourceProvider.Oracle;
    }

    get service(): string {
        return this.properties["SERVICE_NAME"] ?? this.properties["Service"];
    }

    set service(value: string) {
        this.properties["SERVICE_NAME"] = value;
        delete this.properties["Service"];
    }

    get sid(): string {
        return this.properties["SID"];
    }

    set sid(value: string) {
        this.properties["SID"] = value;
    }
}
