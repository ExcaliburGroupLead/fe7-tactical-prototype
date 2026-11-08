import type { Unit } from "../rules/types";
import { TACTICAL_TOWER_UNIT_ID } from "./tacticalTower";

// Existing Bran walk frames, already mapped to Bran by Secrets/Wolves scenes.
// The sheet is 64×64; the common visible crop is x19..42, y32..61. CSS clips
// transparent sheet margins only. No new art, class, equipment or mechanics.
export const TACTICAL_BRAN_WALK = [
  new URL("../../assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_0.png", import.meta.url).href,
  new URL("../../assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_1.png", import.meta.url).href,
  new URL("../../assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_2.png", import.meta.url).href,
  new URL("../../assets/got-book-one/wolves-of-winterfell/art/cast/walk_bran_3.png", import.meta.url).href
] as const;
export function tacticalTowerUnitToken(unit: Readonly<Unit>): HTMLElement | undefined {
  if (unit.id !== TACTICAL_TOWER_UNIT_ID) return;
  const crop = document.createElement("span"); crop.className = "tactical-bran-art";
  const fallback = document.createElement("span"); fallback.className = "tactical-bran-art-fallback"; fallback.textContent = "Bran"; fallback.hidden = true;
  TACTICAL_BRAN_WALK.forEach((source, index) => {
    const image = document.createElement("img"); image.src = source; image.alt = index === 0 ? "Bran, existing character sprite" : "";
    image.className = "tactical-bran-frame"; image.dataset.frame = String(index); image.style.setProperty("--frame", String(index));
    image.addEventListener("error", () => {
      crop.dataset.missingPose = "true";
      if (index === 0) { crop.dataset.missingArt = "true"; fallback.hidden = false; crop.title = "Bran sprite unavailable; labeled blue token fallback."; }
      else crop.title = "Walking pose unavailable; using Bran's existing standing frame.";
    });
    crop.append(image);
  });
  crop.append(fallback); return crop;
}
