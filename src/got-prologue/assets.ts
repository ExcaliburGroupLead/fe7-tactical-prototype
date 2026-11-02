// Vite copies only the images used by this scene into the production build.
export const ART = {
  ground: new URL("../../assets/got-book-one/prologue/art/forest-ground.png", import.meta.url).href,
  pine: new URL("../../assets/got-book-one/prologue/art/pine.png", import.meta.url).href,
  sentinel: new URL("../../assets/got-book-one/prologue/art/sentinel.png", import.meta.url).href,
  shelter: new URL("../../assets/got-book-one/prologue/art/shelter.png", import.meta.url).href,
  firepit: new URL("../../assets/got-book-one/prologue/art/firepit.png", import.meta.url).href,
  birch: new URL("../../assets/got-book-one/prologue/art/birch.png", import.meta.url).href,
  rocks: new URL("../../assets/got-book-one/prologue/art/rocks.png", import.meta.url).href,
  horse_black: new URL("../../assets/got-book-one/prologue/art/horse_black.png", import.meta.url).href,
  horse_brown: new URL("../../assets/got-book-one/prologue/art/horse_brown.png", import.meta.url).href,
  waymar: new URL("../../assets/got-book-one/prologue/art/waymar_royce.png", import.meta.url).href,
  waymar_kneeling: new URL("../../assets/got-book-one/prologue/art/waymar_kneeling.png", import.meta.url).href,
  will: new URL("../../assets/got-book-one/prologue/art/will_ranger.png", import.meta.url).href,
  gared: new URL("../../assets/got-book-one/prologue/art/gared.png", import.meta.url).href,
  wight: new URL("../../assets/got-book-one/prologue/art/waymar_wight.png", import.meta.url).href,
  waymar_fallen: new URL("../../assets/got-book-one/prologue/art/waymar_fallen.png", import.meta.url).href,
  will_fallen: new URL("../../assets/got-book-one/prologue/art/will_fallen.png", import.meta.url).href,
  sword: new URL("../../assets/got-book-one/prologue/art/broken_sword.png", import.meta.url).href,
  other: new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/white_walker.png", import.meta.url).href,
};
export type ArtKey = keyof typeof ART;

const frames = import.meta.glob(["../../assets/got-book-one/prologue/art/animation/walk_*_[0-3].png", "../../assets/got-book-one/prologue/art/animation/action_*_[0-3].png"], { eager: true, query: "?url", import: "default" });
export const ANIMATION_ART = Object.fromEntries(Object.entries(frames).filter(([path]) => /\/(walk_|action_)[a-z_]+_[0-3]\.png$/.test(path)).map(([path, url]) => [path.split("/").pop()!.replace(".png", ""), url as string]));
export const PIXELFX_LICENSE_URL = new URL("../../assets/got-book-one/prologue/art/pixelfx/LICENSE.txt", import.meta.url).href;
export const PIXELFX_NOTICE_URL = new URL("../../assets/got-book-one/prologue/art/pixelfx/NOTICE.md", import.meta.url).href;
export const FX_ART = {
  parry: new URL("../../assets/got-book-one/prologue/art/pixelfx/impacts/parry/parry.png", import.meta.url).href,
  slash: new URL("../../assets/got-book-one/prologue/art/pixelfx/melee/sword-slash/sword-slash.png", import.meta.url).href,
  shatter: new URL("../../assets/got-book-one/prologue/art/pixelfx/ice/ice-shatter/ice-shatter.png", import.meta.url).href,
};
