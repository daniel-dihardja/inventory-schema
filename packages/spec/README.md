# `@menuyukti/inventory-spec`

Canonical inventory specification for menuyukti. The spec version is `0.2.0`.

- **`schemas/`** holds JSON Schema (draft 2020-12) for suppliers, catalog items, recipes, the board, tracked items, and events.
- **`examples/kitchen/`** holds a kitchen-receiving instance that validates against the schemas.
- **`types.ts`** holds TypeScript types aligned with the schemas.

Suppliers, catalog items, and recipes are master data. Tracked items are lots on a board. They reference `catalog_item_id` and `supplier_id`. Recipe components reference `catalog_item_id` too.

```ts
import type { InventoryBoard, InventoryCatalogItem, InventoryItem, InventoryRecipe } from "@menuyukti/inventory-spec"
import catalogItemSchema from "@menuyukti/inventory-spec/schemas/catalog-item.schema.json"
import kitchenCatalog from "@menuyukti/inventory-spec/examples/kitchen/catalog-items.json"
import kitchenRecipes from "@menuyukti/inventory-spec/examples/kitchen/recipes.json"
```
