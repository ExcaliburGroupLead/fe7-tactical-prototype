import { describe, expect, test } from "vitest";
import { compileFixedPromotionRoutes, selectFixedPromotionRoute, type FixedPromotionCatalog, type FixedPromotionRoute } from "../../src/rules/progression/fixedPromotionRoute";

/** Four-route FE6 reference subset, not the full cartridge eligibility table.
 * Pinned 8df37fdea73817ab3fc97d2a1f79c167fe31a2c6:
 * data/gamedata/jinfo.h: fixed links; itemuse_info.h: class membership;
 * src/itemuse.c CanUnitUsePromotionItem: level 10. Original fixture labels,
 * not cartridge IDs, campaign item definitions, or adopted rules. */
export const fourReferencePromotionCatalog: FixedPromotionCatalog = {
  minimumLevel:10,
  classes:[
    {classId:"mercenary",promotesTo:"hero"}, {classId:"hero",promotesTo:null},
    {classId:"knight",promotesTo:"general"}, {classId:"general",promotesTo:null},
    {classId:"cavalier",promotesTo:"paladin"}, {classId:"paladin",promotesTo:null},
    {classId:"archer",promotesTo:"sniper"}, {classId:"sniper",promotesTo:null},
  ],
  items:[
    {itemId:"hero-crest",fromClassIds:["mercenary"]},
    {itemId:"knight-crest",fromClassIds:["knight","cavalier"]},
    {itemId:"orion-bolt",fromClassIds:["archer"]},
  ]
};
const expected: FixedPromotionRoute[]=[
  {fromClassId:"mercenary",toClassId:"hero",itemId:"hero-crest"},
  {fromClassId:"knight",toClassId:"general",itemId:"knight-crest"},
  {fromClassId:"cavalier",toClassId:"paladin",itemId:"knight-crest"},
  {fromClassId:"archer",toClassId:"sniper",itemId:"orion-bolt"}
];
const catalog=()=>structuredClone(fourReferencePromotionCatalog);
describe("neutral fixed promotion route validation",()=>{
  test("compiles exactly the four verified links with explicit item membership",()=>{
    expect(compileFixedPromotionRoutes(catalog())).toEqual(expected);
  });
  for(const route of expected){
    test(`${route.fromClassId} reaches only ${route.toClassId} with correct item and level`,()=>{
      const fixture=catalog(), before=structuredClone(fixture);
      const request={classId:route.fromClassId,itemId:route.itemId,level:9};
      expect(selectFixedPromotionRoute(fixture,request)).toBeUndefined();
      for(const level of [10,20]) expect(selectFixedPromotionRoute(fixture,{...request,level})).toEqual(route);
      for(const item of fixture.items.filter(item=>item.itemId!==route.itemId))
        expect(selectFixedPromotionRoute(fixture,{...request,itemId:item.itemId,level:10})).toBeUndefined();
      expect(selectFixedPromotionRoute(fixture,{...request,classId:route.toClassId,level:20})).toBeUndefined();
      expect(fixture).toEqual(before);
    });
  }
  test("shared Knight Crest follows two distinct class targets, never a supplied target",()=>{
    const fixture=catalog();
    expect(selectFixedPromotionRoute(fixture,{classId:"knight",itemId:"knight-crest",level:10})?.toClassId).toBe("general");
    expect(selectFixedPromotionRoute(fixture,{classId:"cavalier",itemId:"knight-crest",level:10})?.toClassId).toBe("paladin");
    expect(()=>selectFixedPromotionRoute(fixture,{classId:"knight",itemId:"knight-crest",level:10,toClassId:"paladin"} as never)).toThrow(/Malformed promotion route request/);
  });
  test("minimum level is explicit metadata, not a baked-in FE6 campaign rule",()=>{
    const fixture={...catalog(),minimumLevel:12};
    expect(selectFixedPromotionRoute(fixture,{classId:"mercenary",itemId:"hero-crest",level:10})).toBeUndefined();
    expect(selectFixedPromotionRoute(fixture,{classId:"mercenary",itemId:"hero-crest",level:12})?.toClassId).toBe("hero");
  });
  test("compiled route objects cannot mutate the catalog or later selection",()=>{
    const fixture=catalog(), before=structuredClone(fixture);
    compileFixedPromotionRoutes(fixture).splice(0,1);
    expect(compileFixedPromotionRoutes(fixture)).toEqual(expected);
    expect(fixture).toEqual(before);
  });
  test("unknown IDs and malformed level never fabricate a route",()=>{
    const fixture=catalog();
    expect(selectFixedPromotionRoute(fixture,{classId:"unknown",itemId:"hero-crest",level:10})).toBeUndefined();
    expect(selectFixedPromotionRoute(fixture,{classId:"mercenary",itemId:"unknown",level:10})).toBeUndefined();
    for(const level of [0,-1,10.5,NaN]) expect(()=>selectFixedPromotionRoute(fixture,{classId:"mercenary",itemId:"hero-crest",level})).toThrow();
  });
  const invalidCases=[
    {name:"invalid minimum",make:(c:FixedPromotionCatalog)=>({...c,minimumLevel:0}),error:"minimum level"},
    {name:"duplicate class",make:(c:FixedPromotionCatalog)=>({...c,classes:[...c.classes,c.classes[0]]}),error:"Duplicate promotion class"},
    {name:"unknown target",make:(c:FixedPromotionCatalog)=>({...c,classes:c.classes.map(x=>x.classId==="mercenary"?{...x,promotesTo:"unknown"}:x)}),error:"Unknown or self-linked"},
    {name:"self link",make:(c:FixedPromotionCatalog)=>({...c,classes:c.classes.map(x=>x.classId==="mercenary"?{...x,promotesTo:"mercenary"}:x)}),error:"Unknown or self-linked"},
    {name:"chain or cycle",make:(c:FixedPromotionCatalog)=>({...c,classes:c.classes.map(x=>x.classId==="hero"?{...x,promotesTo:"mercenary"}:x)}),error:"terminal one-step"},
    {name:"duplicate item",make:(c:FixedPromotionCatalog)=>({...c,items:[...c.items,c.items[0]]}),error:"Duplicate promotion item"},
    {name:"duplicate member",make:(c:FixedPromotionCatalog)=>({...c,items:c.items.map(x=>x.itemId==="hero-crest"?{...x,fromClassIds:["mercenary","mercenary"]}:x)}),error:"duplicate promotion source"},
    {name:"unknown member",make:(c:FixedPromotionCatalog)=>({...c,items:c.items.map(x=>x.itemId==="hero-crest"?{...x,fromClassIds:["unknown"]}:x)}),error:"unknown or terminal"},
    {name:"promoted member",make:(c:FixedPromotionCatalog)=>({...c,items:c.items.map(x=>x.itemId==="hero-crest"?{...x,fromClassIds:["hero"]}:x)}),error:"unknown or terminal"},
    {name:"missing membership",make:(c:FixedPromotionCatalog)=>({...c,items:c.items.filter(x=>x.itemId!=="orion-bolt")}),error:"missing explicit item membership"},
  ];
  for(const control of invalidCases) test(`rejects ${control.name} before any eligibility result`,()=>{
    const fixture=control.make(catalog()), before=structuredClone(fixture);
    expect(()=>selectFixedPromotionRoute(fixture,{classId:"unknown",itemId:"unknown",level:1})).toThrow(new RegExp(control.error));
    expect(fixture).toEqual(before);
  });
});
