export type JsonSchema = {
  type?: string | string[]
  format?: string
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  enum?: Array<string | number | boolean>
  const?: unknown
  required?: string[]
  properties?: Record<string, JsonSchema>
  additionalProperties?: boolean | JsonSchema
  items?: JsonSchema
  title?: string
  [key: string]: unknown
}

export type InventoryUnit =
  | "kg"
  | "g"
  | "L"
  | "ml"
  | "pcs"
  | "bunch"
  | "clove"
  | "can"
  | "bottle"
  | "pack"
  | "case"
  | "tray"
  | "portion"

export type InventoryAllergen =
  | "gluten"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "peanuts"
  | "soy"
  | "milk"
  | "nuts"
  | "celery"
  | "mustard"
  | "sesame"
  | "sulphites"
  | "lupin"
  | "molluscs"

export type InventoryStorageZone =
  | "dry_store"
  | "pantry"
  | "walk_in_cooler"
  | "walk_in_freezer"
  | "reach_in_cooler"
  | "reach_in_freezer"
  | "prep_area"
  | "bar"
  | "ambient"

export type InventorySupplierAddress = {
  line1: string
  line2?: string
  postal_code?: string
  city: string
  region?: string
  country: string
}

export type InventorySupplier = {
  id: string
  name: string
  legal_name?: string
  code?: string
  account_number?: string
  contact_name?: string
  email?: string
  phone?: string
  address?: InventorySupplierAddress
  tax_id?: string
  vat_id?: string
  currency?: string
  payment_terms?: "prepaid" | "cod" | "net_7" | "net_14" | "net_30" | "net_45" | "net_60"
  payment_terms_days?: number
  delivery_days?: Array<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun">
  lead_time_days?: number
  order_cutoff_time?: string
  min_order_value?: number
  categories?: string[]
  notes?: string
  active: boolean
  created_at: string
  updated_at: string
}

export type InventoryCatalogAlternateSupplier = {
  supplier_id: string
  supplier_sku?: string
  unit_price?: number
  currency?: string
  lead_time_days?: number
}

export type InventoryCatalogUnits = {
  purchase_unit: InventoryUnit
  pack_size: number
  units_per_pack?: number
  recipe_unit?: InventoryUnit
  density_g_per_ml?: number
  yield_percent?: number
  edible_portion_percent?: number
  catch_weight?: boolean
}

export type InventoryCatalogCosting = {
  unit_price?: number
  currency?: string
  price_unit?: InventoryUnit
  vat_rate?: number
  last_purchased_at?: string
}

export type InventoryCatalogPurchasing = {
  min_order_qty?: number
  order_multiple?: number
  lead_time_days?: number
}

export type InventoryCatalogStorage = {
  zone: InventoryStorageZone
  temp_min_c?: number
  temp_max_c?: number
  humidity_max_percent?: number
  shelf_life_days?: number
  shelf_life_after_open_days?: number
  requires_lot_tracking?: boolean
  requires_expiry_tracking?: boolean
  receiving_temp_max_c?: number
  haccp_notes?: string
}

export type InventoryCatalogStockPolicy = {
  par_level?: number
  reorder_point?: number
  max_qty?: number
  count_unit?: InventoryUnit
}

export type InventoryCatalogNutrition = {
  basis?: "g" | "ml"
  energy_kcal?: number
  energy_kj?: number
  fat_g?: number
  saturates_g?: number
  carbohydrate_g?: number
  sugars_g?: number
  protein_g?: number
  fiber_g?: number
  salt_g?: number
}

export type InventoryCatalogItem = {
  id: string
  sku: string
  name: string
  name_de?: string
  brand?: string
  manufacturer?: string
  gtin?: string
  kind:
    | "ingredient"
    | "beverage"
    | "prepared"
    | "packaging"
    | "cleaning"
    | "equipment"
    | "other"
  category:
    | "produce"
    | "meat"
    | "poultry"
    | "seafood"
    | "dairy"
    | "eggs"
    | "bakery"
    | "dry_goods"
    | "grains"
    | "spices"
    | "oils"
    | "sauces"
    | "beverages"
    | "frozen"
    | "prepared"
    | "packaging"
    | "cleaning"
    | "other"
  subcategory?: string
  base_unit: InventoryUnit
  priority?: number
  recipe_eligible: boolean
  active: boolean
  notes?: string
  default_supplier_id?: string
  supplier_sku?: string
  alternate_suppliers?: InventoryCatalogAlternateSupplier[]
  units: InventoryCatalogUnits
  costing?: InventoryCatalogCosting
  purchasing?: InventoryCatalogPurchasing
  storage: InventoryCatalogStorage
  stock_policy?: InventoryCatalogStockPolicy
  allergens: InventoryAllergen[]
  traces: InventoryAllergen[]
  flavor_enhancers: string[]
  dietary_flags: Array<
    | "vegetarian"
    | "vegan"
    | "halal"
    | "kosher"
    | "gluten_free"
    | "dairy_free"
    | "nut_free"
    | "organic"
  >
  additives?: string[]
  ingredients_text?: string
  country_of_origin?: string
  certifications?: Array<
    "organic" | "halal" | "kosher" | "msc" | "asc" | "fair_trade" | "protected_origin" | "other"
  >
  nutrition_per_100?: InventoryCatalogNutrition
  substitute_skus?: string[]
  created_at: string
  updated_at: string
}

export type InventoryRecipeComponent = {
  catalog_item_id: string
  quantity: number
  unit: InventoryUnit
  role?: "ingredient" | "garnish" | "packaging" | "sub_recipe"
}

export type InventoryRecipeStep = {
  order: number
  instruction: string
}

export type InventoryRecipe = {
  id: string
  sku: string
  name: string
  name_de?: string
  kind: "dish" | "prep" | "beverage" | "other"
  yield_qty: number
  yield_unit: InventoryUnit
  output_catalog_item_id?: string
  components: InventoryRecipeComponent[]
  steps?: InventoryRecipeStep[]
  notes?: string
  active: boolean
  created_at: string
  updated_at: string
}

export type InventoryStage = {
  id: string
  label: string
  order: number
  props_schema: JsonSchema
}

export type InventoryBoard = {
  id: string
  version: number
  label: string
  initial_stage_id: string
  item_schema: JsonSchema
  stages: InventoryStage[]
  transitions: [string, string][]
}

export type InventoryItem = {
  id: string
  catalog_item_id: string
  name: string
  quantity: number
  unit: InventoryUnit
  unit_price?: number
  currency?: string
  sku?: string
  lot?: string
  supplier_id?: string
  expires_at?: string
  notes?: string
  stage_id: string
  stage_props: Record<string, unknown>
  board_id: string
  board_version: number
  created_at: string
  updated_at: string
}

export type InventoryEvent = {
  id: string
  type: "item_created" | "item_moved" | "item_updated"
  at: string
  item_id: string
  from_stage_id: string | null
  to_stage_id: string
  stage_props: Record<string, unknown>
  item_snapshot?: Record<string, unknown>
}

export type InventoryState = {
  exampleId: string
  board: InventoryBoard
  suppliers: InventorySupplier[]
  catalogItems: InventoryCatalogItem[]
  recipes: InventoryRecipe[]
  items: InventoryItem[]
  events: InventoryEvent[]
}
