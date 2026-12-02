import { DashboardDataFilter, GridVisualization, RdashDocument } from "@revealbi/dom";
import { DataSourceFactory } from "../DataSourceFactory";

export class FieldListSortingDashboard {

    static createDashboard(): RdashDocument {

        const dataSourceItem = DataSourceFactory.getMarketingDataSourceItem();

        const document = new RdashDocument("Field List Sorting");
        document.description = "Edit a widget to see its field list order";
        document.filters = [new DashboardDataFilter("Territory", dataSourceItem)];
        document.visualizations = [
            new GridVisualization("Asc (default)", dataSourceItem).setColumns("Territory", "Spend", "Budget"),
            new GridVisualization("Desc", dataSourceItem).setColumns("Territory", "Spend", "Budget"),
            new GridVisualization("None (data source order)", dataSourceItem).setColumns("Territory", "Spend", "Budget"),
        ];

        // TabularDataDefinition is not exported, so set the field list sorting in the JSON and load the dashboard back.
        const json: any = document.toJson();
        json.Widgets[1].DataSpec.FieldListSorting = "Desc";
        json.Widgets[2].DataSpec.FieldListSorting = "None";

        return RdashDocument.loadFromJson(JSON.stringify(json));
    }
}
