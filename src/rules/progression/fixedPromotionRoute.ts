/**
 * Neutral, read-only fixed one-step promotion routing contract.
 *
 * This is intentionally not connected to the runtime action planner or any
 * campaign. An adapter supplies trusted authored metadata, including its
 * explicit minimum level and item membership. It does not accept a requested
 * target class or infer one from a name. No inventory, statistics, experience,
 * turn, status, save, or mounted-policy decision is made here.
 */
export interface FixedPromotionClassLink {
  readonly classId: string;
  readonly promotesTo: string | null;
}
export interface FixedPromotionItemMembership {
  readonly itemId: string;
  readonly fromClassIds: readonly string[];
}
export interface FixedPromotionCatalog {
  readonly minimumLevel: number;
  readonly classes: readonly FixedPromotionClassLink[];
  readonly items: readonly FixedPromotionItemMembership[];
}
export interface FixedPromotionRoute {
  readonly fromClassId: string;
  readonly toClassId: string;
  readonly itemId: string;
}
export interface FixedPromotionRouteRequest {
  readonly classId: string;
  readonly itemId: string;
  readonly level: number;
}

function requireRoute(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function identifier(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}
function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/** Validate the entire trusted catalog before producing detached routes.
 * One source can have several explicitly eligible items. One item can support
 * several sources, but their targets still follow individual fixed links. */
export function compileFixedPromotionRoutes(catalog: FixedPromotionCatalog): FixedPromotionRoute[] {
  requireRoute(catalog && positiveInteger(catalog.minimumLevel), "Explicit positive promotion minimum level required");
  requireRoute(Array.isArray(catalog.classes) && catalog.classes.length > 0 && Array.isArray(catalog.items), "Explicit class links and item membership required");
  const links = new Map<string,string|null>();
  for (const entry of catalog.classes) {
    requireRoute(entry && identifier(entry.classId) && (entry.promotesTo === null || identifier(entry.promotesTo)), "Malformed promotion class link");
    requireRoute(!links.has(entry.classId), "Duplicate promotion class identity");
    links.set(entry.classId,entry.promotesTo);
  }
  for (const [source,target] of links) {
    if (target === null) continue;
    requireRoute(target !== source && links.has(target), "Unknown or self-linked promotion target");
    requireRoute(links.get(target) === null, "Only terminal one-step promotion targets are supported");
  }
  const routes: FixedPromotionRoute[]=[];
  const items=new Set<string>(), covered=new Set<string>();
  for (const item of catalog.items) {
    requireRoute(item && identifier(item.itemId) && Array.isArray(item.fromClassIds) && item.fromClassIds.length > 0, "Malformed promotion item membership");
    requireRoute(!items.has(item.itemId), "Duplicate promotion item identity");
    items.add(item.itemId);
    const seen=new Set<string>();
    for(const source of item.fromClassIds) {
      requireRoute(identifier(source) && !seen.has(source), "Invalid or duplicate promotion source membership");
      seen.add(source);
      const target=links.get(source);
      requireRoute(typeof target === "string", "Promotion item references unknown or terminal source class");
      routes.push({fromClassId:source,toClassId:target,itemId:item.itemId});
      covered.add(source);
    }
  }
  for(const [source,target] of links) if(target !== null) requireRoute(covered.has(source), "Promotion source is missing explicit item membership");
  return routes;
}

/** A pure route match, not authorization to perform the game action. Wrong
 * item, below-threshold level, unknown or terminal class produces no route.
 * Malformed trusted metadata fails closed even if the request would miss. */
export function selectFixedPromotionRoute(catalog: FixedPromotionCatalog, request: FixedPromotionRouteRequest): FixedPromotionRoute | undefined {
  const routes=compileFixedPromotionRoutes(catalog);
  requireRoute(request && Object.keys(request).sort().join(",") === "classId,itemId,level" &&
    identifier(request.classId) && identifier(request.itemId) && positiveInteger(request.level), "Malformed promotion route request");
  if(request.level < catalog.minimumLevel) return undefined;
  return routes.find(route=>route.fromClassId===request.classId && route.itemId===request.itemId);
}
