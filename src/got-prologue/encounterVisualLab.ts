import { mountEncounterRoleCues, roleCueStyle } from "./encounterRoleCues";

const presets = {
  original: "none",
  frost: "brightness(1.16) contrast(1.12) saturate(.80)",
} as const;

type Preset = keyof typeof presets;

export function mountEncounterVisualLab(reset: () => void, project: Parameters<typeof mountEncounterRoleCues>[2]): void {
  const map = document.querySelector<HTMLElement>("#prologue-canvas");
  if (!map) return;
  const panel = document.createElement("section");
  panel.id = "encounter-visual-lab";
  panel.setAttribute("aria-label", "Visual lab");
  panel.innerHTML = [
    '<strong>Visual lab</strong>',
    '<span class="lab-status">Sandbox · No saves</span>',
    '<div role="group" aria-label="Compare forest visuals">',
    '<button type="button" data-lab-preset="original">A · Original</button>',
    '<button type="button" data-lab-preset="frost">B · Frost</button>',
    '<button type="button" id="encounter-lab-role-cues">Role cues</button>',
    '<button type="button" id="encounter-lab-reset">Reset clash</button>',
    "</div>",
  ].join("");
  const style = document.createElement("style");
  style.textContent = [
    // The toolbar has its own row. Presets never change the row height or cover the game.
    "body.encounter-lab-active{display:grid;grid-template-rows:auto minmax(0,1fr);}",
    "body.encounter-lab-active #app,body.encounter-lab-active .prologue-shell{min-height:0;height:100%;}",
    "#encounter-visual-lab{min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;",
    "padding:4px 10px;background:#0c171d;color:#e8f1f4;border-bottom:1px solid #91acb8;font:13px/1.4 system-ui;}",
    "#encounter-visual-lab .lab-status{color:#b4cbd4;font-size:11px;}",
    "#encounter-visual-lab [role=group]{display:flex;flex-wrap:wrap;gap:6px;min-width:0;margin-left:auto;}",
    "#encounter-visual-lab button{min-height:44px;padding:5px 8px;border:1px solid #91acb8;background:#152934;}",
    '#encounter-visual-lab button[aria-pressed="true"]{background:#d9f3fa;color:#102127;}',
    "#encounter-visual-lab :focus-visible{outline:2px solid #fff;outline-offset:2px;}",
    // The sandbox forecast is a pixel-grid HUD. Square its real border so
    // subpixel antialias fringes cannot vary with an otherwise identical dock.
    // This is mounted only in the development lab; release HUDs keep their style.
    "body.encounter-lab-active .tutorial-panel[data-forecast-open=true]{border-radius:0;}",
    roleCueStyle(),
  ].join("");
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>("button[data-lab-preset]")];
  function apply(preset: Preset): void {
    // No transform, geometry, game state, storage or HUD changes.
    map!.style.filter = presets[preset];
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.labPreset === preset));
  }
  for (const button of buttons) button.addEventListener("click", () => apply(button.dataset.labPreset as Preset));
  panel.querySelector("#encounter-lab-reset")!.addEventListener("click", reset);
  // Activating or navigating toolbar controls must not advance the scene.
  panel.addEventListener("keydown", event => event.stopPropagation());
  apply("original");
  document.head.append(style);
  document.body.prepend(panel);
  document.body.classList.add("encounter-lab-active");
  mountEncounterRoleCues(map, panel.querySelector<HTMLButtonElement>("#encounter-lab-role-cues")!, project);
}
