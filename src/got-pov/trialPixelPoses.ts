import type { BattleUnit } from "./types";

export type TrialWeapon = "sword" | "axe" | "lance" | "bow";
export type PixelPose = "ready" | "windup" | "stride" | "swing" | "extend" | "recover" | "hurt" | "dodge" | "down";
type Pixel = [number, number, number, number, string];
const ink = "#101a24", leather = "#544034", steel = "#8cabb8", edge = "#e2eae5";
const palettes = {
  player: { cloth: "#426a8c", lit: "#8fbad0", shadow: "#27455f" },
  enemy: { cloth: "#875450", lit: "#c58c78", shadow: "#543737" }
};
const poses: Record<PixelPose, { head: [number, number]; hand: [number, number]; feet: [number, number] }> = {
  ready: { head: [0, 0], hand: [20, 22], feet: [1, 0] },
  windup: { head: [-2, 1], hand: [12, 16], feet: [-1, 1] },
  stride: { head: [2, 0], hand: [16, 17], feet: [-3, 3] },
  swing: { head: [2, 1], hand: [24, 17], feet: [-3, 4] },
  extend: { head: [4, 2], hand: [25, 23], feet: [-4, 5] },
  recover: { head: [1, 1], hand: [23, 27], feet: [-2, 3] },
  hurt: { head: [-3, 2], hand: [19, 24], feet: [-3, 1] },
  dodge: { head: [-4, 6], hand: [17, 26], feet: [-3, 2] },
  down: { head: [0, 3], hand: [20, 24], feet: [0, 1] }
};

function rects(pixels: Pixel[]) {
  return pixels.map(([x,y,w,h,fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`).join("");
}

/** Hand-authored 40×40 pixel cels, not named cast art or sheet extractions. */
export function trialFigureMarkup(unit: Pick<BattleUnit, "team">, weapon: TrialWeapon | undefined, pose: PixelPose, releasedBow = false): string {
  const { cloth, lit, shadow } = palettes[unit.team];
  const { head: [x, y], hand: [hx, hy], feet: [rear, front] } = poses[pose];
  const swing = pose === "swing" || pose === "extend", wind = pose === "windup" || pose === "stride";
  const body = rects([
    [8+rear, 33, 6, 3, ink], [10+rear, 29, 4, 5, shadow],
    [17+front, 33, 7, 3, ink], [17+front, 29, 5, 5, steel],
    [10+x, 18+y, 12, 11, ink], [11+x, 19+y, 10, 9, cloth],
    [12+x, 20+y, 3, 7, lit], [11+x, 27+y, 10, 2, leather],
    [15+x, 27+y, 2, 2, "#cfb077"],
    [11+x, 9+y, 9, 9, ink], [12+x, 10+y, 7, 5, steel],
    [13+x, 10+y, 4, 1, edge], [14+x, 15+y, 6, 3, "#cda88a"],
    [17+x, 15+y, 2, 1, ink], [13+x, 18+y, 6, 2, shadow],
    [8+x, 21+y, 4, 6, shadow], [8+x, 24+y, 3, 3, leather]
  ]);
  const arm = rects([
    [Math.min(17+x,hx), hy, Math.abs(17+x-hx)+2, 2, shadow],
    [17+x, Math.min(20+y,hy), 2, Math.abs(20+y-hy)+2, cloth],
    [hx, hy, 3, 3, "#cda88a"]
  ]);
  // Distinct hand-drawn weapon cels; no smooth rotation/sliding of a ready sprite alone.
  const blade = `<g transform="translate(${hx} ${hy})">${weapon === "bow" ? rects([
    [5,-9,2,3,leather], [7,-7,2,4,"#c8955a"], [9,-4,2,8,"#e6b879"],
    [7,4,2,4,"#c8955a"], [5,8,2,2,leather],
    ...(wind ? [[4,-7,1,5,edge],[2,-2,1,5,edge],[4,3,1,5,edge]] as Pixel[] : [[5,-7,1,15,edge]] as Pixel[]),
    ...(!releasedBow ? [[2,0,12,1,"#edd7a4"],[12,-1,2,3,edge]] as Pixel[] : [])
  ]) : weapon ? rects([
    ...(wind ? [[-6,-7,3,3,edge],[-4,-5,4,3,steel],[-1,-3,3,3,edge]] as Pixel[] :
      swing ? [[2,0,10,2,steel],[11,-1,3,2,edge],[3,-1,7,1,edge]] as Pixel[] :
      pose === "recover" ? [[2,1,3,2,steel],[4,3,3,2,edge],[6,5,3,2,steel]] as Pixel[] :
      [[2,-5,2,6,steel],[3,-9,2,5,edge],[4,-10,1,2,edge]] as Pixel[]),
    [0,-1,2,4,"#b99a63"],
    ...(weapon === "axe" ? [[wind?-7:swing||pose === "recover"?7:2,wind?-8:swing?-4:pose === "recover"?1:-10,5,4,"#c3d3d6"]] as Pixel[] : []),
    ...(weapon === "lance" ? [[wind?-10:swing||pose === "recover"?10:4,wind?-8:swing?0:pose === "recover"?6:-11,5,1,"#c3a379"]] as Pixel[] : [])
  ]) : ""}</g>`;
  return `<svg class="combat-pixel-figure" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect x="6" y="36" width="27" height="2" fill="#10191daa"/><g${pose === "down" ? ' transform="translate(-3 45) rotate(-90)"' : ""}>${body}${arm}${blade}</g></svg>`;
}
