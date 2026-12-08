# Reveal DOM for TypeScript

`@revealbi/dom` lets you create, manipulate, and serialize Reveal `.rdash` dashboard
documents as plain TypeScript objects — in the browser or in Node. It has **no direct
dependency on the Reveal SDK**: you can build and serialize dashboards entirely from
JSON, and opt in to the SDK only when you need to render a dashboard in a `RevealView`
or read one back from a live `RVDashboard`.

## Installation

```bash
npm install @revealbi/dom
```

To render dashboards (or load them from a Reveal server) you also need the Reveal client SDK:

```bash
npm install reveal-sdk
```

## Reveal SDK 2.0 & the adapter

Reveal SDK 2.0 replaced the legacy jQuery `$.ig` global with a real package
(`reveal-sdk`, ESM) and a `Reveal` global (script tag). `@revealbi/dom` never imports
the SDK directly — instead you **register** it once, and the DOM's `load()` /
`toRVDashboard()` bridge methods use whatever you registered. This keeps the DOM
SDK-agnostic (and fully usable in Node with no SDK at all) while keeping the same
`RdashDocument` API existing apps already use.

### NPM / ESM

```ts
import * as RevealSdk from "reveal-sdk";
import { registerRevealSdk } from "@revealbi/dom";

// once, at application startup
registerRevealSdk(RevealSdk);
RevealSdk.RevealSdkSettings.setBaseUrl("https://your-reveal-server/");
```

### Script tag / CDN (IIFE)

Load the SDK and the DOM as globals — `Reveal` and `RevealDom`. The DOM
**auto-detects** the `Reveal` global, so no `registerRevealSdk` call is needed:

```html
<script src="https://cdn.jsdelivr.net/npm/reveal-sdk/dist/reveal-sdk.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@revealbi/dom/index.iife.js"></script>
<script>
  (async () => {
    Reveal.RevealSdkSettings.setBaseUrl("https://your-reveal-server/");

    const doc  = await RevealDom.RdashDocument.load("Sales");
    const view = new Reveal.RevealView("#viewer");
    view.dashboard = await doc.toRVDashboard();
  })();
</script>
```

> **CDN ESM note:** if you load the SDK from its ESM URL (`reveal-sdk.esm.js`) it
> sets no global, so the DOM can't auto-detect it — call
> `registerRevealSdk(RevealSdk)` explicitly with the imported namespace.

## Working with dashboards

### Build a dashboard and render it

```ts
import { RdashDocument } from "@revealbi/dom";

const doc = new RdashDocument("My Dashboard");
// ...add data sources & visualizations...

const rv   = await doc.toRVDashboard();        // RdashDocument -> RVDashboard
const view = new RevealView("#viewer");
view.dashboard = rv;
```

### Load an existing dashboard, edit it, render it

```ts
const doc = await RdashDocument.load("Sales"); // by id from the Reveal server
doc.title = "Sales (edited)";
view.dashboard = await doc.toRVDashboard();
```

`RdashDocument.load()` accepts a dashboard **id**, an `.rdash` **`Blob`**, or a live
**`RVDashboard`** instance.

### JSON & files — no SDK required

These run anywhere (Node or browser) with no SDK registered:

```ts
const doc  = RdashDocument.loadFromJson(jsonString);
const doc2 = await RdashDocument.loadFromBuffer(rdashBytes);

const json = doc.toJson();         // object
const text = doc.toJsonString();   // string
const blob = doc.toBlob();         // .rdash Blob
```

A visualization the library can't read, such as the old map visualization, doesn't stop the dashboard from loading: it
becomes an `UnsupportedVisualization`, whose `reason` says why, and is saved as it was read. Its title, position and
size can still be changed, and `import()` skips it with a warning.

## Upgrading from 1.x

| | 1.x | 2.0 |
|---|---|---|
| SDK delivery | `<script>` → `$.ig` global | `reveal-sdk` (NPM/ESM) or `Reveal` global (IIFE) |
| Wiring | implicit (DOM reached `$.ig`) | `registerRevealSdk(RevealSdk)` once at startup |
| `RdashDocument.load()` / `toRVDashboard()` | — | **unchanged** |
| DOM script-tag global | `window.dom` | `window.RevealDom` |

The only change for your dashboard code is a one-time `registerRevealSdk(...)` when you
use the SDK via NPM/ESM — or nothing at all when you use the script-tag globals (the
`Reveal` global is auto-detected). Your `load()` / `toRVDashboard()` call sites do not
change.

### Custom adapter (advanced)

`registerRevealSdk` accepts the `reveal-sdk` namespace, or a custom object implementing
`RevealSdkAdapter` if you need full control over how dashboards are loaded and converted:

```ts
import { registerRevealSdk, RevealSdkAdapter } from "@revealbi/dom";

const adapter: RevealSdkAdapter = {
  loadDashboardById:       (id)   => /* ... */,
  createDashboardFromJson: (json) => /* ... */,
  dashboardToJson:         (rv)   => /* ... */,
};
registerRevealSdk(adapter);
```

## Date filter rules and IDs

New date filters default to AllTime when no rule is supplied, including title-only dashboard filters. Use the same rule API for dashboard, tabular-field, and XMLA date filters:

```ts
import { DashboardDateFilter, DateTimeFilter, XmlaDateFilter, DateFilterRule,
    PeriodType, DateLinkFilter } from "@revealbi/dom";

const allDates = new DashboardDateFilter();
const titledDates = new DashboardDateFilter("All Dates");
const allFieldDates = new DateTimeFilter();
const allXmlaDates = new XmlaDateFilter();

const salesDate = new DashboardDateFilter("Sales Date",
    DateFilterRule.last(90, PeriodType.Day, false));
doc.filters.push(salesDate);
salesDate.rule = DateFilterRule.this(PeriodType.Quarter);
salesDate.rule = DateFilterRule.next(7, PeriodType.Day);

const fieldDate = new DateTimeFilter(DateFilterRule.previous(3, PeriodType.Month));
const xmlaDate = new XmlaDateFilter(DateFilterRule.toDate(PeriodType.Year));
const customDate = new DashboardDateFilter(
    DateFilterRule.custom(new Date(2026, 0, 1), null));

visualization.connectDashboardFilter(salesDate, "OrderDate");
const dateLink = new DateLinkFilter(salesDate, targetDateFilter);
// Or: new DateLinkFilter(salesDate, targetDateFilter.id)
```

`last` is a rolling window; `previous` selects complete preceding periods. `next` starts at the beginning of the next period. For days only, `DateFilterRule.next(7, PeriodType.Day, true)` selects today and the following six days. All periods accept and serialize `includeToday: true`, matching the .NET DOM, but the option only affects day windows. Omitting it or passing `false` retains the existing behavior and omits the wire flag. Starting today requires the matching Reveal SDK release with Next-day include-today support (see [the .NET parity change](https://github.com/RevealBi/Reveal.Sdk.Dom/pull/443)); older SDKs ignore `true` and still start tomorrow. `this` selects the current period in full. `toDate` selects its start through today. Supported periods are `Day`, `Week`, `Month`, `Quarter`, `Semester`, and `Year`. Weeks start on Monday. `last` and `toDate` accept `includeToday`; `false` evaluates the window as of yesterday. `custom` accepts inclusive endpoints, with null/undefined for an open endpoint. Each endpoint is the `Date`'s local calendar date (its time of day is ignored), so `new Date(2026, 0, 1)` means 1 January 2026 in any time zone; a `Date` that is exactly UTC midnight, such as `new Date("2026-01-01")` or `new Date(Date.UTC(2026, 0, 1))`, keeps its UTC date. `DateFilterRule.allTime` removes the date restriction.

Assigning the public `rule` property to a field filter activates rule filtering and clears its old selected values. Omitted or `undefined` constructor rules default to AllTime; an explicit `null` rule remains invalid. Assigning `null` or `undefined` through `rule` is also invalid; use `DateFilterRule.allTime` to remove a selection. Date filters expose no `setRule` method. Raw `ruleType`, `customRule`, `customDateRange`, and `includeToday` properties are private; `DateRuleType` is no longer exported. Saved legacy wire values remain readable and round-trip through private serialization members. Fiscal settings belong on `DateField.settings` or `DateTimeField.settings` (`DateTimeFieldSettings`), not the old filter-level property.

New documents use **format 8**, and new date filters have unique GUIDs. Saved date-filter IDs, including `_date` and GUIDs, survive loading, cloning, and import. A date filter with a missing ID is incomplete input: it receives a normal generated GUID rather than being mapped to `_date`, and a missing rule defaults to AllTime. Separate legacy binding targets that omit `GlobalFilterId` still resolve to `_date`. Bindings, imports, and links use the selected filter's actual ID. Replace `new DashboardDateFilterBinding("OrderDate")` with `new DashboardDateFilterBinding(salesDate, "OrderDate")`, or use `connectDashboardFilter`. Without a field name, `connectDashboardFilter` and `connectDashboardFilters` bind each date filter to the item's only `DateField` or `DateTimeField` (or, when it has several, the one named `Date`), and throw when there is no such field; pass the field name to `connectDashboardFilter` in that case. Date links require both source and target filters/IDs.

The writer emits the date hierarchies, field settings, XMLA drill members, and single-value conditional formatting required by the new format. Older dashboards load, save, and import through the normal serialization path; loaded documents keep their version and legacy date values. Malformed JSON still reports a parse error.

The tested runtime baseline is **Reveal SDK 2.2.1**, not a claim about the earliest supported release. SDK 1.7.3 rewrites date IDs regardless of the declared format and is incompatible with GUID-based creation.

## Grid settings

A grid can be saved already grouped, summarized and sorted, with pinned columns and hyperlinks; Reveal applies these
settings when the dashboard opens, and users can still change them. Name each column by its field name:

```ts
import { GridVisualization, GridColumnHyperlink, GridColumnPinPosition, GridSummaryType,
    SortingType, UrlLink, UrlLinkTarget } from "@revealbi/dom";

const grid = new GridVisualization("Orders", ordersItem)
    .setColumns("Region", "Country", "Customer", "Website", "Amount", "Orders")
    .groupBy("Region")                                 // groups, in order; Asc by default
    .groupBy("Country", SortingType.Desc)
    .summarize("Amount")                               // the summary row; Sum by default
    .summarize("Orders", GridSummaryType.Count)
    .sortBy("Amount", SortingType.Desc)                // sorts, in order; Asc by default
    .configureColumn("Customer", column => column.pinPosition = GridColumnPinPosition.Left)
    .configureColumn("Website", column => column.hyperlink = new GridColumnHyperlink(
        new UrlLink("Open website", "https://example.com", UrlLinkTarget.NewTab),
        "Visit"))
    .configureSettings(settings => {
        settings.isPagingEnabled = true;
        settings.pageSize = 100;
    });
```

Reveal names a grouped, summarized or configured column by its caption (the field's label), not its field name;
`groupBy`, `summarize` and `configureColumn` find the caption from the field name. The `settings.groupedColumns`,
`settings.summarizedColumns` and `settings.columnSettings` lists take the caption directly.

Reveal sorts a grid by the sorting of its fields. `settings.sortedColumns`, which names fields by field name, only sets
the order of those sorts, and Reveal drops an entry whose field isn't sorted. `sortBy` sets both, and throws when the
grid's data has no such field. `sortBy(field, SortingType.None)` removes a sort. Reveal sorts grouped fields first, in
the order they are grouped, then the other sorted fields in the order of `settings.sortedColumns`.

Reveal groups a sorted field in the direction of its sort, so `groupBy` and `sortBy` on the same field keep the two
directions the same: the last call sets both, unless it passes `SortingType.None`.
