// Dev visual lab only. This overlay reads the existing render snapshot and
// projection; the live scene, actor hit targets and saves never receive it.
const roleArtwork = {
  player: { color: "#4c9cff", shape: "M2 2h12v12H2z" },
  enemy: { color: "#ef5555", shape: "M8 1l7 13H1z" },
  ally: { color: "#56cf8a", shape: "M8 1a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" },
  support: { color: "#efca4f", shape: "M6 1h4v5h5v4h-5v5H6v-5H1V6h5z" },
} as const;
type Role = keyof typeof roleArtwork;
const roleOf = { will: "ally", waymar: "player", other: "enemy" } as const;
// The visual lab mounts at the authored clash. No temporary Support actor is
// present, so that glyph appears in the legend only, not as a simulated unit.
type Project = (x: number, y: number) => { x: number; y: number } | null | undefined;

function icon(role: Role): SVGSVGElement {
  const { color, shape } = roleArtwork[role];
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const geometry = document.createElementNS(svg.namespaceURI, "path");
  geometry.setAttribute("fill", color);
  geometry.setAttribute("d", shape);
  svg.append(geometry);
  return svg;
}

export const roleCueStyle = () => [
  "body.encounter-lab-active #encounter-lab-role-cues{min-height:44px;padding:3px 8px;font-size:11px;}",
  ".lab-role-overlay{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden;}",
  ".lab-role-marker{position:absolute;transform:translate(-50%,-100%);width:15px;height:15px;",
  "display:grid;place-items:center;background:#101820;border:1px solid #f0f4f5;border-radius:2px;}",
  ".lab-role-marker svg{display:block;width:10px;height:10px;}",
  ".lab-role-legend-on span[data-faction]::before{display:none;}",
  ".unit-legend .lab-role-legend::before{display:none;}",
  ".lab-role-legend svg{display:block;width:100%;height:100%;}",
  ".lab-role-legend{width:10px;height:10px;display:inline-block;vertical-align:-1px;margin-right:2px;}",
].join("");

export function mountEncounterRoleCues(map: HTMLElement, toggle: HTMLButtonElement, project: Project): void {
  const field = map.parentElement;
  const legend = field?.querySelector<HTMLElement>(".unit-legend");
  if (!field || !legend) { toggle.hidden = true; return; }

  const layer = document.createElement("div");
  layer.className = "lab-role-overlay"; layer.hidden = true;
  layer.setAttribute("aria-hidden", "true");
  const badges = Object.entries(roleOf).map(([actor, role]) => {
    const badge = document.createElement("span");
    badge.className = "lab-role-marker";
    badge.dataset.labRole = role; badge.dataset.labActor = actor;
    badge.hidden = true;
    badge.append(icon(role));
    layer.append(badge);
    return { actor, badge };
  });
  field.append(layer);

  const legendIcons = (Object.keys(roleArtwork) as Role[]).flatMap(role => {
    const label = legend.querySelector(`[data-faction="${role}"]`);
    if (!label) return [];
    const wrap = document.createElement("span");
    wrap.className = "lab-role-legend"; wrap.dataset.labRole = role; wrap.hidden = true;
    wrap.setAttribute("aria-hidden", "true");
    wrap.append(icon(role)); label.prepend(wrap);
    return [wrap];
  });

  let frame = 0;
  function paint(): void {
    const canvas = map.querySelector("canvas");
    const bounds = layer.getBoundingClientRect();
    const board = canvas?.getBoundingClientRect();
    const inClash = document.body.dataset.tutorialLesson === "clash";
    for (const { actor, badge } of badges) {
      const raw = canvas?.getAttribute(`data-tutorial-${actor}`);
      const [x, y] = raw?.split(",").map(Number) ?? [];
      const point = inClash && canvas?.dataset.tutorialHold === "true" &&
        canvas.getAttribute(`data-tutorial-${actor}-visible`) === "true" &&
        Number.isFinite(x) && Number.isFinite(y) ? project(x, y - 33) : null;
      // A rendered actor may be flagged visible while outside the canvas view.
      badge.hidden = !point || !board || point.x < board.left || point.x > board.right ||
        point.y < board.top || point.y > board.bottom;
      if (!point || badge.hidden) continue;
      const left = `${(point.x - bounds.left).toFixed(2)}px`;
      const top = `${(point.y - bounds.top - 3).toFixed(2)}px`;
      if (badge.style.left !== left) badge.style.left = left;
      if (badge.style.top !== top) badge.style.top = top;
    }
    frame = requestAnimationFrame(paint);
  }
  function apply(enabled: boolean): void {
    cancelAnimationFrame(frame);
    toggle.setAttribute("aria-pressed", String(enabled));
    layer.hidden = !enabled;
    legend!.classList.toggle("lab-role-legend-on", enabled);
    for (const marker of legendIcons) marker.hidden = !enabled;
    if (enabled) paint();
  }
  toggle.addEventListener("click", () => apply(toggle.getAttribute("aria-pressed") !== "true"));
  window.addEventListener("pagehide", () => cancelAnimationFrame(frame), { once: true });
  apply(false);
}
