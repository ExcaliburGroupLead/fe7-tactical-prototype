const presets = {
  original: "none",
  frost: "brightness(1.16) contrast(1.12) saturate(.80)",
} as const;

type Preset = keyof typeof presets;

export function mountEncounterVisualLab(reset: () => void): void {
  const map = document.querySelector<HTMLElement>("#prologue-canvas");
  if (!map) return;
  const panel = document.createElement("details");
  panel.id = "encounter-visual-lab";
  panel.innerHTML = [
    "<summary>Visual lab</summary>",
    '<div role="group" aria-label="Compare forest visuals">',
    "<p>Forest clash · Sandbox only. Campaign saves are untouched.</p>",
    '<button type="button" data-lab-preset="original">A · Original</button>',
    '<button type="button" data-lab-preset="frost">B · Frost</button>',
    '<button type="button" id="encounter-lab-reset">Reset clash</button>',
    "</div>",
  ].join("");
  const style = document.createElement("style");
  style.textContent = [
    "#encounter-visual-lab{position:fixed;top:64px;right:10px;z-index:30;",
    "max-width:min(270px,calc(100vw - 20px));background:#0c171deF;color:#e8f1f4;",
    "border:1px solid #91acb8;border-radius:6px;font:13px/1.4 system-ui;}",
    "#encounter-visual-lab summary{cursor:pointer;min-height:36px;padding:8px 12px;}",
    "#encounter-visual-lab [role=group]{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px 10px;}",
    "#encounter-visual-lab p{margin:0;width:100%;font-size:12px;}",
    "#encounter-visual-lab button{min-height:44px;padding:6px 8px;border:1px solid #91acb8;background:#152934;}",
    '#encounter-visual-lab button[aria-pressed="true"]{background:#d9f3fa;color:#102127;}',
    "#encounter-visual-lab :focus-visible{outline:2px solid #fff;outline-offset:2px;}",
  ].join("");
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>("button[data-lab-preset]")];
  function apply(preset: Preset): void {
    // No transform, geometry, game state, storage or HUD changes.
    map!.style.filter = presets[preset];
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.labPreset === preset));
  }
  for (const button of buttons) button.addEventListener("click", () => apply(button.dataset.labPreset as Preset));
  panel.querySelector("#encounter-lab-reset")!.addEventListener("click", reset);
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape" && panel.open) {
      event.preventDefault();
      panel.open = false;
      panel.querySelector("summary")?.focus();
    }
    event.stopPropagation();
  });
  apply("original");
  document.head.append(style);
  document.body.append(panel);
}
