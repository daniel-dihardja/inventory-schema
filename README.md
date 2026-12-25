# Inventory board

**Inventory specification** (JSON Schema + TypeScript types + kitchen example), with a reference viewer as a separate package.

## Kanban-inspired inventory

These specs are modeled after a **kanban board**. In kanban, work items move through columns (stages) along allowed transitions, carrying whatever details matter in each column. An inventory system behaves the same way: stock items move through lifecycle stages (e.g. delivered → quality check → store → preparation → archive), and each stage can require its own fields.

| Kanban | Inventory |
| --- | --- |
| Columns | Stages (`board.json` → `stages`) |
| Cards | Tracked items (`items.json`) |
| Move rules | Transitions (`board.json` → `transitions`) |
| Per-column fields | Per-stage `props_schema` |
| Activity log | Append-only events (`events.jsonl`) |

Master data sits beside the board. It has three files.

- **Suppliers** (`suppliers.json`) are the vendor master.
- **Catalog items** (`catalog-items.json`) are the restaurant product master. They hold identity, units, costing, storage, allergens, and par levels.
- **Recipes** (`recipes.json`) list the catalog items and quantities that make a dish, prep, or beverage.

Tracked items are concrete lots on the board. They point at catalog items and suppliers.

That parallel is intentional: instead of hard-coding one warehouse or kitchen flow, you **define a custom inventory setup by shaping the board schema**—which stages exist, which moves are allowed, and which properties each stage needs. The kitchen receiving example (`examples/kitchen/`) is one such setup; a retail stockroom, cold-chain receiving line, or prep-only board would use the same schema shapes with different stage labels, transitions, and `props_schema` definitions.

![Kitchen inventory board in the reference viewer — stages with props and items, allowed transitions, and the event log](docs/viewer-kitchen.png)

```text
inventory/
  packages/
    spec/                   # @menuyukti/inventory-spec  ← the product
      schemas/              # supplier, catalog-item, recipe, board, item, event
      examples/kitchen/     # board, suppliers, catalog-items, recipes, items, events
      types.ts
    viewer/                 # @menuyukti/inventory-viewer  ← example consumer
      src/
```

## Specification

| Artifact | Role |
| --- | --- |
| `packages/spec/schemas/*.schema.json` | Canonical shapes for suppliers, catalog items, recipes, board, tracked items, and events. Spec version `0.2.0` |
| `packages/spec/types.ts` | TypeScript types aligned with those schemas |
| `packages/spec/examples/kitchen/` | One valid instance (kitchen receiving board) |

Consumers should treat schemas as the source of truth. Edit example JSON under `examples/kitchen/` and re-validate; do not invent parallel shapes in app code.

### Files in an inventory instance

An inventory instance has six files.

- **`suppliers.json`** is the vendor master. It holds contacts, terms, delivery days, and lead time.
- **`catalog-items.json`** is the product master that the restaurant buys and uses.
- **`recipes.json`** is the recipe master. Each recipe has a yield, components, and optional steps.
- **`board.json`** holds stages, transitions, the initial stage, and a `props_schema` for each stage. The kitchen example closes finished lots in an `archive` stage.
- **`items.json`** holds current tracked stock. Each item has a catalog link, quantity, stage, and stage props.
- **`events.jsonl`** is append-only history of `item_created`, `item_moved`, and `item_updated` events. A create event uses a null `from_stage_id`. A move or update event uses a stage id. An update keeps the item on the same stage.

### Recipe coverage

A recipe stores what a kitchen needs to make a dish, prep, or beverage.

- Identity is `sku`, `name`, `name_de`, and `kind`.
- Yield is `yield_qty` and `yield_unit`. A prep recipe must name the prepared catalog item it makes in `output_catalog_item_id`.
- Each component has a `catalog_item_id`, `quantity`, `unit`, and optional `role`.
- Steps are ordered instructions.

A component must point at an active catalog item with `recipe_eligible: true`. Its unit must equal or convert to the item's `recipe_unit` or `base_unit`. Mass converts to mass and volume converts to volume. Mass and volume convert to each other only when the item has `density_g_per_ml`.

### Catalog item coverage

A catalog item stores the fields a restaurant needs to buy, store, cost, prep, and label a product:

- identity: `sku`, names, brand, GTIN, kind, category
- units and yield: base / purchase / recipe units, pack size, density, trim yield, catch weight
- sourcing: default and alternate suppliers, supplier SKU, MOQ, lead time
- costing: unit price, currency, VAT, last purchase date
- storage and HACCP: zone, temperatures, shelf life, lot/expiry tracking
- stock policy: par, reorder point, max quantity
- labeling: EU allergens, traces, additives, dietary flags, origin, certifications, nutrition

## Packages

| Package | Name | Purpose |
| --- | --- | --- |
| Spec | `@menuyukti/inventory-spec` | Schemas, types, kitchen example |
| Viewer | `@menuyukti/inventory-viewer` | Vite + React UI that loads and validates the kitchen example |

Import from the spec package:

```ts
import type { InventoryCatalogItem, InventoryItem, InventoryRecipe } from "@menuyukti/inventory-spec"
import catalogItemSchema from "@menuyukti/inventory-spec/schemas/catalog-item.schema.json"
import board from "@menuyukti/inventory-spec/examples/kitchen/board.json"
```

## Run the example viewer

```bash
pnpm install
pnpm dev
```

Open the URL Vite prints (default http://localhost:5173).

```bash
pnpm typecheck   # all packages
pnpm build       # viewer production build
```

No database. Change files under `packages/spec/` and refresh the viewer.
