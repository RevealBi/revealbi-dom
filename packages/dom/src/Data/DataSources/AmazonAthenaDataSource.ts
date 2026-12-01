import { DataSourceProvider } from "../../Core/Constants/DataSourceProvider";
import { DatabaseDataSource } from "../DatabaseDataSource";

export class AmazonAthenaDataSource extends DatabaseDataSource {
    constructor()
    constructor(title: string)
    constructor(title: string, subtitle: string)
    constructor(title: string = "", subtitle: string = "") {
        super(title, subtitle);
        this.provider = DataSourceProvider.AmazonAthena;
    }

    get dataCatalog(): string {
        return this.properties["dataCatalog"] ?? this.properties["DataCatalog"];
    }

    set dataCatalog(value: string) {
        this.properties["dataCatalog"] = value;
        delete this.properties["DataCatalog"];
    }

    get outputLocation(): string {
        return this.properties["outputLocation"] ?? this.properties["OutputLocation"];
    }

    set outputLocation(value: string) {
        this.properties["outputLocation"] = value;
        delete this.properties["OutputLocation"];
    }

    get region(): string {
        return this.properties["region"] ?? this.properties["Region"];
    }

    set region(value: string) {
        this.properties["region"] = value;
        delete this.properties["Region"];
    }

    get workgroup(): string {
        return this.properties["workgroup"] ?? this.properties["Workgroup"];
    }

    set workgroup(value: string) {
        this.properties["workgroup"] = value;
        delete this.properties["Workgroup"];
    }
}
