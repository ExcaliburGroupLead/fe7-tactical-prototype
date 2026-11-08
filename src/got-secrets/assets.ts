export const ART={
  courtyard:new URL("../../assets/got-book-one/wolves-of-winterfell/art/environments/winterfell-courtyard.png",import.meta.url).href,
  tower:new URL("../../assets/got-book-one/winterfell-secrets/art/tower-exterior.png",import.meta.url).href,
  crypt:new URL("../../assets/got-book-one/winterfell-secrets/art/crypt.png",import.meta.url).href,
  solar:new URL("../../assets/got-book-one/winterfell-secrets/art/solar.png",import.meta.url).href,
  branBed:new URL("../../assets/got-book-one/winterfell-secrets/art/props/bran_bed.png",import.meta.url).href,
  robert:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/robert_baratheon.png",import.meta.url).href,
  ned:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/eddard_stark.png",import.meta.url).href,
  catelyn:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/catelyn_stark.png",import.meta.url).href,
  sansa:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/sansa_stark.png",import.meta.url).href,
  joffrey:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/joffrey_baratheon.png",import.meta.url).href,
  jaime:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/jaime_lannister.png",import.meta.url).href,
  cersei:new URL("../../assets/got-book-one/pixel-sprites/simplified-v02/native/cersei_lannister.png",import.meta.url).href,
  bran:new URL("../../assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png",import.meta.url).href,
};
const frames={...import.meta.glob("../../assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_*.png",{eager:true,query:"?url",import:"default"}),...import.meta.glob("../../assets/got-book-one/wolves-of-winterfell/art/cast/action_bran_climb_*.png",{eager:true,query:"?url",import:"default"})};
export const ANIMATION_ART=Object.fromEntries(Object.entries(frames).filter(([p])=>/\/(walk_bran|action_bran_climb)_[0-3]\.png$/.test(p)).map(([p,url])=>[p.split('/').pop()!.replace('.png','').replace('action_bran_climb','climb_bran'),url as string]));
