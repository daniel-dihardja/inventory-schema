import Ajv2020 from "ajv/dist/2020"
import addFormats from "ajv-formats"

import type {
  InventoryBoard,
  InventoryCatalogItem,
  InventoryEvent,
  InventoryItem,
  InventoryRecipe,
  InventoryState,
  InventorySupplier,
  InventoryUnit,
  JsonSchema,
} from "@menuyukti/inventory-spec"
import boardJson from "@menuyukti/inventory-spec/examples/kitchen/board.json"
import catalogItemsJson from "@menuyukti/inventory-spec/examples/kitchen/catalog-items.json"
import eventsRaw from "@menuyukti/inventory-spec/examples/kitchen/events.jsonl?raw"
import itemsJson from "@menuyukti/inventory-spec/examples/kitchen/items.json"
import recipesJson from "@menuyukti/inventory-spec/examples/kitchen/recipes.json"
import suppliersJson from "@menuyukti/inventory-spec/examples/kitchen/suppliers.json"
import boardSchema from "@menuyukti/inventory-spec/schemas/board.schema.json"
import catalogItemSchema from "@menuyukti/inventory-spec/schemas/catalog-item.schema.json"
import catalogItemsSchema from "@menuyukti/inventory-spec/schemas/catalog-items.schema.json"
import eventSchema from "@menuyukti/inventory-spec/schemas/event.schema.json"
import itemSchema from "@menuyukti/inventory-spec/schemas/item.schema.json"
import itemsSchema from "@menuyukti/inventory-spec/schemas/items.schema.json"
import recipeSchema from "@menuyukti/inventory-spec/schemas/recipe.schema.json"
import recipesSchema from "@menuyukti/inventory-spec/schemas/recipes.schema.json"
import supplierSchema from "@menuyukti/inventory-spec/schemas/supplier.schema.json"
import suppliersSchema from "@menuyukti/inventory-spec/schemas/suppliers.schema.json"

function createAjv(): Ajv2020 {
  const ajv = new Ajv2020({ allErrors: true, strict: false })
  addFormats(ajv)
  return ajv
}

function getValidator(ajv: Ajv2020, schema: object) {
  const schemaId =
    "$id" in schema && typeof schema.$id === "string" ? schema.$id : undefined
  if (schemaId) {
    const existing = ajv.getSchema(schemaId)
    if (existing) return existing
  }
  return ajv.compile(schema)
}

function assertValid(
  ajv: Ajv2020,
  schema: object,
  data: unknown,
  label: string,
): void {
  const validate = getValidator(ajv, schema)
  if (validate(data)) return
  const messages = (validate.errors ?? []).map((err) => err.message ?? "invalid")
  throw new Error(`Invalid ${label}: ${messages.join("; ")}`)
}

function parseEvents(ajv: Ajv2020, raw: string): InventoryEvent[] {
  const events: InventoryEvent[] = []
  for (const [index, line] of raw.split("\n").entries()) {
    const text = line.trim()
    if (!text) continue
    const parsed: unknown = JSON.parse(text)
    assertValid(ajv, eventSchema, parsed, `events.jsonl line ${index + 1}`)
    events.push(parsed as InventoryEvent)
  }
  return events
}

function canTransition(board: InventoryBoard, from: string, to: string): boolean {
  return board.transitions.some(([source, target]) => source === from && target === to)
}

function assertBoardRules(board: InventoryBoard): void {
  const stageIds = new Set<string>()
  const orders = new Set<number>()
  for (const stage of board.stages) {
    if (stageIds.has(stage.id)) {
      throw new Error(`Duplicate stage id ${stage.id}`)
    }
    stageIds.add(stage.id)
    if (orders.has(stage.order)) {
      throw new Error(`Duplicate stage order ${stage.order}`)
    }
    orders.add(stage.order)
  }
  if (!stageIds.has(board.initial_stage_id)) {
    throw new Error(`initial_stage_id ${board.initial_stage_id} is not a stage`)
  }
  for (const [from, to] of board.transitions) {
    if (!stageIds.has(from) || !stageIds.has(to)) {
      throw new Error(`Transition ${from} -> ${to} references an unknown stage`)
    }
  }
}

function assertEventRules(
  ajv: Ajv2020,
  board: InventoryBoard,
  event: InventoryEvent,
  itemIds: Set<string>,
): void {
  if (!itemIds.has(event.item_id)) {
    throw new Error(`Event ${event.id} references unknown item ${event.item_id}`)
  }
  if (event.type === "item_created" && event.from_stage_id != null) {
    throw new Error(`Event ${event.id} create must have from_stage_id null`)
  }
  if (
    (event.type === "item_moved" || event.type === "item_updated") &&
    event.from_stage_id == null
  ) {
    throw new Error(`Event ${event.id} ${event.type} must have from_stage_id`)
  }
  const stageIds = new Set(board.stages.map((stage) => stage.id))
  if (!stageIds.has(event.to_stage_id)) {
    throw new Error(`Event ${event.id} has unknown to_stage_id ${event.to_stage_id}`)
  }
  if (event.from_stage_id != null) {
    if (!stageIds.has(event.from_stage_id)) {
      throw new Error(`Event ${event.id} has unknown from_stage_id ${event.from_stage_id}`)
    }
    if (event.type === "item_updated") {
      if (event.from_stage_id !== event.to_stage_id) {
        throw new Error(`Event ${event.id} update must keep stage ${event.from_stage_id}`)
      }
    } else if (!canTransition(board, event.from_stage_id, event.to_stage_id)) {
      throw new Error(
        `Event ${event.id} transition ${event.from_stage_id} -> ${event.to_stage_id} not allowed`,
      )
    }
  } else if (
    event.type === "item_created" &&
    event.to_stage_id !== board.initial_stage_id
  ) {
    throw new Error(`Event ${event.id} create must enter ${board.initial_stage_id}`)
  }

  const stage = board.stages.find((entry) => entry.id === event.to_stage_id)
  if (!stage) throw new Error(`Missing stage ${event.to_stage_id}`)
  assertValid(ajv, stage.props_schema, event.stage_props, `event ${event.id} stage_props`)
}

function assertUniqueIds(ids: string[], label: string): void {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`Duplicate ${label} id ${id}`)
    seen.add(id)
  }
}

function assertCatalogRules(
  catalogItems: InventoryCatalogItem[],
  supplierIds: Set<string>,
): void {
  const skus = new Set<string>()
  for (const item of catalogItems) {
    if (skus.has(item.sku)) {
      throw new Error(`Duplicate catalog sku ${item.sku}`)
    }
    skus.add(item.sku)
  }
  for (const item of catalogItems) {
    if (item.default_supplier_id && !supplierIds.has(item.default_supplier_id)) {
      throw new Error(
        `Catalog item ${item.sku} references unknown default_supplier_id ${item.default_supplier_id}`,
      )
    }
    for (const alternate of item.alternate_suppliers ?? []) {
      if (!supplierIds.has(alternate.supplier_id)) {
        throw new Error(
          `Catalog item ${item.sku} references unknown alternate supplier ${alternate.supplier_id}`,
        )
      }
    }
    for (const substitute of item.substitute_skus ?? []) {
      if (!skus.has(substitute)) {
        throw new Error(`Catalog item ${item.sku} references unknown substitute sku ${substitute}`)
      }
    }
  }
}

const unitDimension: Partial<Record<InventoryUnit, "mass" | "volume">> = {
  kg: "mass",
  g: "mass",
  L: "volume",
  ml: "volume",
}

function unitConverts(
  from: InventoryUnit,
  to: InventoryUnit,
  densityGPerMl: number | undefined,
): boolean {
  if (from === to) return true
  const fromDimension = unitDimension[from]
  const toDimension = unitDimension[to]
  if (!fromDimension || !toDimension) return false
  return fromDimension === toDimension || densityGPerMl != null
}

function assertRecipeRules(
  recipes: InventoryRecipe[],
  catalogById: Map<string, InventoryCatalogItem>,
): void {
  const skus = new Set<string>()
  for (const recipe of recipes) {
    if (skus.has(recipe.sku)) {
      throw new Error(`Duplicate recipe sku ${recipe.sku}`)
    }
    skus.add(recipe.sku)
    if (recipe.output_catalog_item_id) {
      const output = catalogById.get(recipe.output_catalog_item_id)
      if (!output) {
        throw new Error(
          `Recipe ${recipe.sku} references unknown output_catalog_item_id ${recipe.output_catalog_item_id}`,
        )
      }
      if (output.kind !== "prepared") {
        throw new Error(
          `Recipe ${recipe.sku} output ${output.sku} must be a prepared catalog item`,
        )
      }
    }
    const stepOrders = new Set<number>()
    for (const step of recipe.steps ?? []) {
      if (stepOrders.has(step.order)) {
        throw new Error(`Recipe ${recipe.sku} has duplicate step order ${step.order}`)
      }
      stepOrders.add(step.order)
    }
    for (const component of recipe.components) {
      const catalogItem = catalogById.get(component.catalog_item_id)
      if (!catalogItem) {
        throw new Error(
          `Recipe ${recipe.sku} references unknown catalog_item_id ${component.catalog_item_id}`,
        )
      }
      if (!catalogItem.recipe_eligible || !catalogItem.active) {
        throw new Error(
          `Recipe ${recipe.sku} uses ${catalogItem.sku}, which is not an active recipe-eligible catalog item`,
        )
      }
      if (component.role === "sub_recipe" && catalogItem.kind !== "prepared") {
        throw new Error(
          `Recipe ${recipe.sku} sub_recipe ${catalogItem.sku} must be a prepared catalog item`,
        )
      }
      const targets = [catalogItem.units.recipe_unit, catalogItem.base_unit].filter(
        (unit): unit is InventoryUnit => unit != null,
      )
      const density = catalogItem.units.density_g_per_ml
      if (!targets.some((target) => unitConverts(component.unit, target, density))) {
        throw new Error(
          `Recipe ${recipe.sku} uses ${component.unit} for ${catalogItem.sku}, which does not convert to ${targets.join(" or ")}`,
        )
      }
    }
  }
}

function assertItemRules(
  ajv: Ajv2020,
  board: InventoryBoard,
  item: InventoryItem,
  catalogById: Map<string, InventoryCatalogItem>,
  supplierIds: Set<string>,
): void {
  if (item.board_id !== board.id) {
    throw new Error(`Item ${item.id} board_id mismatch`)
  }
  if (item.board_version !== board.version) {
    throw new Error(`Item ${item.id} board_version mismatch`)
  }
  const catalogItem = catalogById.get(item.catalog_item_id)
  if (!catalogItem) {
    throw new Error(`Item ${item.id} references unknown catalog_item_id ${item.catalog_item_id}`)
  }
  if (item.sku && item.sku !== catalogItem.sku) {
    throw new Error(`Item ${item.id} sku ${item.sku} does not match catalog sku ${catalogItem.sku}`)
  }
  if (item.supplier_id && !supplierIds.has(item.supplier_id)) {
    throw new Error(`Item ${item.id} references unknown supplier_id ${item.supplier_id}`)
  }
  const stage = board.stages.find((entry) => entry.id === item.stage_id)
  if (!stage) {
    throw new Error(`Item ${item.id} unknown stage ${item.stage_id}`)
  }
  assertValid(ajv, stage.props_schema, item.stage_props, `item ${item.id} stage_props`)
}

/**
 * Load schemas first, then validate board / master data / items / events.
 */
export function loadInventoryState(): InventoryState {
  const ajv = createAjv()
  ajv.addSchema(itemSchema)
  ajv.addSchema(catalogItemSchema)
  ajv.addSchema(supplierSchema)
  ajv.addSchema(recipeSchema)
  ajv.addSchema(eventSchema)

  getValidator(ajv, boardSchema)
  getValidator(ajv, itemsSchema)
  getValidator(ajv, suppliersSchema)
  getValidator(ajv, catalogItemsSchema)
  getValidator(ajv, recipesSchema)

  assertValid(ajv, boardSchema, boardJson, "board.json")
  assertValid(ajv, suppliersSchema, suppliersJson, "suppliers.json")
  assertValid(ajv, catalogItemsSchema, catalogItemsJson, "catalog-items.json")
  assertValid(ajv, recipesSchema, recipesJson, "recipes.json")
  assertValid(ajv, itemsSchema, itemsJson, "items.json")

  const board: InventoryBoard = {
    id: boardJson.id,
    version: boardJson.version,
    label: boardJson.label,
    initial_stage_id: boardJson.initial_stage_id,
    item_schema: itemSchema as JsonSchema,
    stages: boardJson.stages as unknown as InventoryBoard["stages"],
    transitions: boardJson.transitions as [string, string][],
  }
  assertBoardRules(board)

  for (const stage of board.stages) {
    ajv.compile(stage.props_schema)
  }

  const suppliers = suppliersJson as InventorySupplier[]
  assertUniqueIds(
    suppliers.map((supplier) => supplier.id),
    "supplier",
  )
  const supplierIds = new Set(suppliers.map((supplier) => supplier.id))

  const catalogItems = catalogItemsJson as InventoryCatalogItem[]
  assertUniqueIds(
    catalogItems.map((item) => item.id),
    "catalog item",
  )
  assertCatalogRules(catalogItems, supplierIds)
  const catalogById = new Map(catalogItems.map((item) => [item.id, item]))

  const recipes = recipesJson as InventoryRecipe[]
  assertUniqueIds(
    recipes.map((recipe) => recipe.id),
    "recipe",
  )
  assertRecipeRules(recipes, catalogById)

  const items = (itemsJson as InventoryItem[]).map((item) => {
    assertValid(ajv, itemSchema, item, `item ${item.id}`)
    assertItemRules(ajv, board, item, catalogById, supplierIds)
    return item
  })

  const events = parseEvents(ajv, eventsRaw)
  const itemIds = new Set(items.map((item) => item.id))
  for (const event of events) {
    assertEventRules(ajv, board, event, itemIds)
  }

  return {
    exampleId: "kitchen_receiving",
    board,
    suppliers,
    catalogItems,
    recipes,
    items,
    events,
  }
}
