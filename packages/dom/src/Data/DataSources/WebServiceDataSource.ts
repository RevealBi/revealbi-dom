import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { DataSource } from "../DataSource";

export class WebServiceDataSource extends DataSource {
    constructor()
    constructor(title: string)
    constructor(title: string, subtitle: string)
    constructor(title: string = "", subtitle: string = "") {
        super(title, subtitle);
        this.provider = DataSourceProvider.WebService;
    }

    get url(): string {
        return this.properties["Url"] ?? this.properties["URL"];
    }

    set url(value: string) {
        this.properties["Url"] = value;
        delete this.properties["URL"];
    }

    get useAnonymousAuthentication(): boolean {
        return this.properties["_rpUseAnonymousAuthentication"] ?? this.properties["UseAnonymousAuthentication"];
    }

    set useAnonymousAuthentication(value: boolean) {
        this.properties["_rpUseAnonymousAuthentication"] = value;
        delete this.properties["UseAnonymousAuthentication"];
    }
}
