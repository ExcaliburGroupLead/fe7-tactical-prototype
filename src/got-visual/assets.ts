// Deliberate review allowlist: no scene scenery, reference boards or ROM inputs.
export const ART = {
  waymar: new URL("../../assets/got-book-one/prologue/art/waymar_royce.png", import.meta.url).href,
  will: new URL("../../assets/got-book-one/prologue/art/will_ranger.png", import.meta.url).href,
  gared: new URL("../../assets/got-book-one/prologue/art/gared.png", import.meta.url).href,
  wight: new URL("../../assets/got-book-one/prologue/art/waymar_wight.png", import.meta.url).href,
  waymar_fallen: new URL("../../assets/got-book-one/prologue/art/waymar_fallen.png", import.meta.url).href,
  will_fallen: new URL("../../assets/got-book-one/prologue/art/will_fallen.png", import.meta.url).href,
  other: new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/white_walker.png", import.meta.url).href,
};
const frames = import.meta.glob("../../assets/got-book-one/prologue/art/animation/action_{waymar,other,wight}_{0,2,3}.png", { eager:true, query:"?url", import:"default" });
export const ANIMATION_ART = Object.fromEntries(Object.entries(frames).map(([path,url])=>[path.split("/").pop()!.replace(".png",""),url as string]));
