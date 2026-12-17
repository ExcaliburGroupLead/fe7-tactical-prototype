import { combatDuration, combatFrame, combatQueueLabel, combatStrikeLabel, type CombatClip, type CombatFrame } from "./combatPresentation";
import type { BattleUnit } from "./types";
import "./combatPlayer.css";

export interface CombatSprite {
  /** Repository-owned, preloaded 64×64 PNGs, facing right, feet at (32,60). */
  ready: string;
  prepare?: string;
  strike?: string;
  recover?: string;
  hurt?: string;
  defeated?: string;
}

export interface CombatPlayerOptions {
  /** Explicit content binding only; never infer identity from a class or costume. */
  spriteFor?(unit: BattleUnit): CombatSprite | undefined;
  onComplete(): void;
  onBusyChange?(busy: boolean): void;
}

export interface CombatPlayer {
  play(clips: readonly CombatClip[], reducedMotion?: boolean): void;
  skip(): void;
  cancel(): void;
  isPlaying(): boolean;
  destroy(): void;
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const lerp = (start: number, end: number, value: number) => start + (end - start) * clamp(value);
type FigureRole = "shield" | "bow" | "medic" | "raider" | "captain";

function roleOf(unit: BattleUnit): FigureRole {
  if (unit.healingPower > 0) return "medic";
  if (unit.maxRange > 1) return "bow";
  if (unit.id === "foe-leader") return "captain";
  return unit.team === "player" ? "shield" : "raider";
}

/** Original neutral prototype figures. No story-cast frames or house emblems are assigned here. */
export function figureMarkup(unit: BattleUnit): string {
  const role = roleOf(unit);
  const cloth = unit.team === "player" ? "#527f9e" : "#a35d56";
  const trim = unit.team === "player" ? "#9ec0c5" : "#d0aa8e";
  const weapon = role === "bow"
    ? '<path d="M48 13 L55 20 L58 34 L55 48 L48 55" fill="none" stroke="#c0a16b" stroke-width="3"/><path d="M48 13 L48 55" fill="none" stroke="#e1d7b6" stroke-width="1"/><path data-part="nocked-arrow" d="M39 33 H62 M59 30 L63 33 L59 36" fill="none" stroke="#e9dfbd" stroke-width="2"/>'
    : role === "medic"
      ? '<path d="M43 29 H56 V42 H43 Z" fill="#ded8bb"/><path d="M48 31 H51 V40 H48 Z M45 34 H54 V37 H45 Z" fill="#4d7f6f"/>'
      : '<path d="M45 32 L54 9 L57 11 L49 34 Z" fill="#d3ddd8"/><path d="M44 30 L53 34 L52 37 L43 33 Z" fill="#b3a272"/><path d="M45 33 L49 35 L46 43 L42 41 Z" fill="#6b4b36"/>';
  const shield = role === "shield" || role === "captain"
    ? `<path d="M11 31 L25 28 L29 34 L27 48 L20 56 L12 49 Z" fill="${trim}"/><path d="M14 33 L23 31 L26 35 L24 46 L20 51 L15 47 Z" fill="#52616b"/><path d="M19 33 H22 V47 H19 Z" fill="#b9c6ba"/>`
    : '<path d="M18 31 H24 L25 46 L20 48 L16 43 Z" fill="#b6a082"/>';
  const helmet = role === "captain"
    ? '<path d="M24 9 H39 V20 H24 Z" fill="#9ca9a7"/><path d="M22 15 H42 V20 H22 Z" fill="#677b80"/><path d="M29 3 H35 V9 H29 Z" fill="#b29b67"/>'
    : role === "medic"
      ? '<path d="M24 9 H39 V16 H24 Z M22 12 H26 V21 H22 Z" fill="#d4cfaf"/>'
      : '<path d="M25 8 H38 V13 H25 Z M22 12 H41 V20 H22 Z" fill="#677881"/><path d="M25 10 H38 V13 H25 Z" fill="#a1adad"/>';
  return `<svg class="combat-pixel-figure" viewBox="0 0 64 80" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true" focusable="false">
    <ellipse cx="31" cy="73" rx="22" ry="4" fill="#0b1c2580"/>
    <path d="M22 31 L14 63 H42 L43 33 Z" fill="#253e4d"/>
    <g data-part="rear-leg"><path d="M31 48 H39 L43 67 H35 Z" fill="#394a52"/><path d="M35 65 H46 V72 H34 Z" fill="#252e32"/></g>
    <g data-part="lead-leg"><path d="M23 48 H32 L29 68 H21 Z" fill="#54616a"/><path d="M18 65 H30 V72 H17 Z" fill="#29353a"/></g>
    <path d="M23 27 H38 L43 48 L37 54 H21 L19 46 Z" fill="${cloth}"/>
    <path d="M24 28 H29 V47 H24 Z M35 29 H39 L41 47 H36 Z" fill="${trim}"/>
    <path d="M21 46 H42 V50 H21 Z" fill="#4f4034"/><path d="M29 45 H34 V50 H29 Z" fill="#c3ad78"/>
    <path d="M25 15 H38 V26 H25 Z M28 25 H35 V30 H28 Z" fill="#bea489"/>
    ${helmet}<path d="M34 18 H38 V21 H34 Z" fill="#25333a"/>
    ${shield}
    ${role === "medic" ? '<path d="M16 41 H27 V52 H16 Z" fill="#b79c69"/><path d="M19 43 H24 V47 H19 Z" fill="#e2d7b5"/>' : ""}
    <g data-part="weapon-arm"><path d="M35 29 H42 L47 34 L44 40 L38 37 Z" fill="${cloth}"/><path d="M43 32 H48 V39 H43 Z" fill="#bfa58a"/>${weapon}</g>
  </svg>`;
}

/** Plays already-committed results. This component has no access to campaign or storage reducers. */
export function createCombatPlayer(host: HTMLElement, options: CombatPlayerOptions): CombatPlayer {
  const region = document.createElement("section");
  region.id = "pov-combat";
  region.className = "combat-player";
  region.hidden = true;
  region.dataset.busy = "false";
  region.dataset.stage = "complete";
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "Combat playback");
  region.innerHTML = `
    <div class="combat-player-heading"><div><p class="combat-eyebrow">A CHRONICLE OF ICE & STEEL</p><h2>Combat</h2><p id="pov-combat-strike" class="combat-strike" hidden></p></div><button id="pov-combat-skip" type="button">Skip animation</button></div>
    <div class="combat-hud">
      <div><span id="pov-combat-actor-role" class="combat-unit-role"></span><strong id="pov-combat-actor-name"></strong><p id="pov-combat-actor-hp"></p><progress id="pov-combat-actor-bar" aria-label="Acting unit HP"></progress></div>
      <span class="combat-hud-versus" aria-hidden="true">×</span>
      <div><span id="pov-combat-target-role" class="combat-unit-role"></span><strong id="pov-combat-target-name"></strong><p id="pov-combat-target-hp"></p><progress id="pov-combat-target-bar" aria-label="Target HP"></progress></div>
    </div>
    <div class="combat-arena" aria-hidden="true">
      <div class="combat-moon"></div><div class="combat-treeline"></div><div class="combat-ground"></div><div class="combat-distant-hills"></div>
      <div id="pov-combat-actor" class="combat-fighter combat-fighter-actor"><div class="combat-facing"></div></div>
      <div id="pov-combat-target" class="combat-fighter combat-fighter-target"><div class="combat-facing"></div></div>
      <div id="pov-combat-projectile" class="combat-projectile" hidden><svg viewBox="0 0 52 14"><path d="M1 7 H47 M39 1 L49 7 L39 13 M8 3 L13 7 L8 11" fill="none" stroke="#e6dec0" stroke-width="3"/></svg></div>
      <div id="pov-combat-impact" class="combat-impact" hidden><svg viewBox="0 0 80 80"><path d="M7 57 L64 8 L30 57 L73 34 L37 72" fill="none" stroke="#f0ddb5" stroke-width="5"/><path d="M5 22 L18 28 M58 64 L72 70 M66 4 L69 15" stroke="#cbb06e" stroke-width="3"/></svg></div>
      <div id="pov-combat-care" class="combat-care" hidden><span class="combat-bandage"></span><span class="combat-care-plus">+</span></div>
      <div id="pov-combat-amount" class="combat-amount"></div>
    </div>
    <p id="pov-combat-status" class="combat-status" role="status" aria-live="polite"></p>
    <p id="pov-combat-sequence" class="combat-sequence"></p>`;
  host.replaceChildren(region);
  const node = <T extends HTMLElement = HTMLElement>(selector: string) => region.querySelector<T>(selector)!;
  const skipButton = node<HTMLButtonElement>("#pov-combat-skip");
  const actorFigure = node("#pov-combat-actor"), targetFigure = node("#pov-combat-target");
  const actorFacing = actorFigure.querySelector<HTMLElement>(".combat-facing")!;
  const targetFacing = targetFigure.querySelector<HTMLElement>(".combat-facing")!;
  const arena = node(".combat-arena"), projectile = node("#pov-combat-projectile"), impact = node("#pov-combat-impact"), care = node("#pov-combat-care");
  const amount = node("#pov-combat-amount"), status = node("#pov-combat-status");
  let queue: CombatClip[] = [];
  let current = 0;
  let playing = false;
  let reduced = false;
  let destroyed = false;
  let generation = 0;
  let request = 0;
  let started = 0;
  let hiddenAt: number | null = null;
  let mountedClip = "";
  let announcedStage = "";

  function setHP(selector: string, value: number, maximum: number) {
    node(selector).textContent = `${value}/${maximum} HP`;
    const bar = node<HTMLProgressElement>(selector.replace("-hp", "-bar"));
    bar.max = maximum; bar.value = value;
  }

  const boundSprites = new Map<HTMLElement, CombatSprite>();
  function mountFigure(facing: HTMLElement, unit: BattleUnit) {
    facing.innerHTML = figureMarkup(unit);
    boundSprites.delete(facing);
    const sprite = options.spriteFor?.(unit);
    facing.parentElement!.dataset.sprite = String(Boolean(sprite));
    if (!sprite) return;
    boundSprites.set(facing, sprite);
    const img = document.createElement("img");
    img.className = "combat-native-sprite"; img.alt = ""; img.draggable = false;
    img.addEventListener("error", () => {
      boundSprites.delete(facing); img.remove();
      facing.parentElement!.dataset.sprite = "false";
    }, { once: true });
    img.src = sprite.ready;
    facing.append(img);
  }
  function pose(facing: HTMLElement, action: string) {
    const sprite = boundSprites.get(facing);
    if (!sprite) return;
    const key = action === "defeat" ? "defeated" : action;
    const url = sprite[key as keyof CombatSprite] ?? sprite.ready;
    const img = facing.querySelector<HTMLImageElement>(".combat-native-sprite")!;
    if (img.getAttribute("src") !== url) img.src = url;
  }

  function mountClip(clip: CombatClip) {
    mountedClip = clip.id;
    announcedStage = "";
    mountFigure(actorFacing, clip.actor); mountFigure(targetFacing, clip.target);
    for (const [side, unit] of [["actor", clip.actor], ["target", clip.target]] as const) {
      node(`#pov-combat-${side}-role`).textContent = `${unit.team === "player" ? "Ally" : "Opponent"} · ${roleOf(unit) === "medic" ? "Care" : roleOf(unit) === "bow" ? "Ranged" : "Melee"}`;
      node(`#pov-combat-${side}-name`).parentElement!.dataset.team = unit.team;
    }
    actorFigure.dataset.role = roleOf(clip.actor); targetFigure.dataset.role = roleOf(clip.target);
    actorFigure.dataset.team = clip.actor.team; targetFigure.dataset.team = clip.target.team;
    node("#pov-combat-actor-name").textContent = clip.actor.name;
    node("#pov-combat-target-name").textContent = clip.target.name;
    setHP("#pov-combat-actor-hp", clip.actor.hp, clip.actor.maxHp);
    node("#pov-combat-sequence").textContent = combatQueueLabel(queue, current);
    const strike = node("#pov-combat-strike");
    strike.hidden = !clip.strikeRole;
    strike.textContent = clip.strikeRole ? combatStrikeLabel(clip) : "";
    if (clip.strikeRole) {
      region.dataset.strikeRole = clip.strikeRole; region.dataset.exchangeId = clip.exchangeId;
    } else {
      delete region.dataset.strikeRole; delete region.dataset.exchangeId;
    }
    region.dataset.clipId = clip.id; region.dataset.kind = clip.type;
    region.dataset.ranged = String(clip.ranged); region.dataset.defeated = String(clip.defeated);
  }

  function renderFrame(clip: CombatClip, frame: CombatFrame) {
    if (mountedClip !== clip.id) mountClip(clip);
    region.dataset.stage = frame.stage;
    region.dataset.reducedMotion = String(reduced);
    actorFigure.dataset.action = frame.actorAction; targetFigure.dataset.action = frame.targetAction;
    setHP("#pov-combat-target-hp", frame.displayTargetHp, clip.target.maxHp);
    pose(actorFacing, reduced ? "ready" : frame.actorAction);
    pose(targetFacing, reduced ? "ready" : frame.targetAction);
    const hit = frame.stage === "impact" || frame.stage === "recover" || frame.stage === "complete";
    const progress = frame.progress;
    const width = arena.clientWidth;
    const figureWidth = actorFigure.clientWidth || 96;
    const actorCenter = width * .12 + figureWidth / 2;
    const targetCenter = width * .88 - figureWidth / 2;
    const contactDistance = Math.max(20, targetCenter - actorCenter - figureWidth * .7);
    const approach = !clip.ranged ? Math.sin(Math.PI * clamp((progress - (clip.type === "heal" ? .08 : .12)) / (clip.type === "heal" ? .72 : .76))) : 0;
    const recoil = frame.targetAction === "hurt" ? Math.sin(Math.PI * clamp((progress - .46) / .32)) * 13 : 0;
    const falling = frame.targetAction === "defeat" && !boundSprites.get(targetFacing)?.defeated ? clamp((progress - .48) / .38) : 0;
    actorFigure.style.transform = reduced ? "none" : `translateX(${Math.max(0, approach) * contactDistance}px)`;
    targetFigure.style.transform = reduced ? "none" : `translateX(${recoil}px) translateY(${falling * 20}px) rotate(${-falling * 78}deg)`;
    targetFigure.style.opacity = clip.defeated && hit ? String(reduced ? .45 : lerp(1, .3, falling)) : "1";
    const arm = actorFacing.querySelector<SVGGElement>('[data-part="weapon-arm"]')!;
    const legs = actorFacing.querySelectorAll<SVGGElement>('[data-part$="leg"]');
    let armAngle = 0;
    if (!reduced) {
      if (clip.type === "heal") armAngle = frame.actorAction === "ready" ? 0 : -28;
      else if (clip.ranged) armAngle = frame.actorAction === "prepare" ? -16 : frame.actorAction === "strike" ? 14 : 0;
      else if (frame.actorAction === "prepare") armAngle = -lerp(0, 65, progress / .2);
      else if (frame.actorAction === "strike") armAngle = lerp(-65, 85, (progress - .2) / .28);
      else if (frame.actorAction === "recover") armAngle = lerp(85, 0, (progress - .65) / .35);
    }
    arm.setAttribute("transform", `rotate(${armAngle} 40 30)`);
    const nocked = actorFacing.querySelector<SVGPathElement>('[data-part="nocked-arrow"]');
    if (nocked) nocked.style.visibility = frame.actorAction === "strike" || frame.actorAction === "recover" ? "hidden" : "visible";
    legs.forEach((leg, index) => leg.setAttribute("transform", `rotate(${reduced ? 0 : Math.sin(progress * Math.PI * 8 + index * Math.PI) * approach * 13} 30 49)`));
    projectile.hidden = reduced || clip.type !== "attack" || !clip.ranged || frame.projectileProgress === null;
    if (!projectile.hidden) projectile.style.transform = `translateX(${lerp(actorCenter + 25, targetCenter - 25, frame.projectileProgress!)}px)`;
    impact.hidden = reduced || clip.type !== "attack" || frame.effectAlpha <= 0;
    impact.style.left = `${targetCenter - 40}px`; impact.style.opacity = String(frame.effectAlpha);
    care.hidden = reduced || clip.type !== "heal" || frame.effectAlpha <= 0;
    care.style.left = `${targetCenter - 35}px`; care.style.opacity = String(frame.effectAlpha);
    amount.hidden = !hit;
    amount.textContent = `${clip.type === "heal" ? "+" : "−"}${clip.amount}`;
    amount.className = `combat-amount ${clip.type === "heal" ? "combat-amount-care" : ""}`;
    amount.style.left = `${targetCenter - 24}px`;
    amount.style.transform = reduced ? "none" : `translateY(${-Math.min(18, Math.max(0, progress - .45) * 40)}px)`;
    if (announcedStage !== frame.stage) {
      announcedStage = frame.stage;
      const prefix = clip.strikeRole ? `${combatStrikeLabel(clip)}: ` : "";
      status.textContent = prefix + (frame.stage === "complete"
        ? clip.type === "heal" ? `${clip.actor.name} restored ${clip.amount} HP to ${clip.target.name}.` : `${clip.actor.name} dealt ${clip.amount} damage to ${clip.target.name}.${clip.defeated ? ` ${clip.target.name} is down.` : ""}`
        : hit ? clip.type === "heal" ? `Care restores ${clip.amount} HP.` : `${clip.amount} damage.${clip.defeated ? " Target defeated." : ""}`
        : frame.stage === "prepare" ? `${clip.actor.name} prepares ${clip.type === "heal" ? "care" : clip.ranged ? "a bow shot" : "a strike"}.`
        : `${clip.actor.name} ${clip.type === "heal" ? "applies care" : clip.ranged ? "releases the arrow" : "strikes"}.`);
    }
  }

  function finish(token: number) {
    if (destroyed || token !== generation || !playing) return;
    cancelAnimationFrame(request); request = 0;
    const final = queue[queue.length - 1]; current = queue.length - 1;
    try {
      if (final) renderFrame(final, combatFrame(final, combatDuration(final, reduced), reduced));
    } catch { status.textContent = "Combat resolved. The committed encounter is ready."; }
    playing = false; hiddenAt = null;
    region.dataset.busy = "false"; skipButton.disabled = true;
    try { options.onBusyChange?.(false); }
    finally { if (!destroyed && token === generation) options.onComplete(); }
  }

  function tick(time: number, token: number) {
    request = 0;
    if (destroyed || !playing || token !== generation || hiddenAt !== null) return;
    try {
      const clip = queue[current];
      const duration = combatDuration(clip, reduced);
      const elapsed = Math.max(0, time - started);
      renderFrame(clip, combatFrame(clip, elapsed, reduced));
      if (elapsed >= duration) {
        if (current === queue.length - 1) { finish(token); return; }
        current += 1; started = time; mountClip(queue[current]);
        renderFrame(queue[current], combatFrame(queue[current], 0, reduced));
      }
      request = requestAnimationFrame(next => tick(next, token));
    } catch {
      // Canonical gameplay is already committed; a visual failure must release input.
      finish(token);
    }
  }

  function skip() { finish(generation); }
  function cancel() {
    generation += 1; cancelAnimationFrame(request); request = 0;
    const notify = playing;
    playing = false; hiddenAt = null; queue = []; current = 0; mountedClip = "";
    region.hidden = true; region.dataset.busy = "false"; skipButton.disabled = true;
    if (notify) options.onBusyChange?.(false);
  }
  function play(clips: readonly CombatClip[], reducedMotion = false) {
    if (destroyed) return;
    cancel();
    const token = ++generation;
    queue = structuredClone([...clips]); current = 0; reduced = reducedMotion;
    if (!queue.length) { options.onComplete(); return; }
    playing = true; region.hidden = false; region.dataset.busy = "true"; skipButton.disabled = false;
    started = performance.now(); hiddenAt = document.hidden ? started : null;
    try {
      mountClip(queue[0]); renderFrame(queue[0], combatFrame(queue[0], 0, reduced));
      region.scrollIntoView({ block: "nearest", behavior: "instant" });
      options.onBusyChange?.(true);
      if (token === generation && playing && hiddenAt === null) request = requestAnimationFrame(time => tick(time, token));
    } catch { finish(token); }
  }
  function visibility() {
    if (!playing || destroyed) return;
    if (document.hidden && hiddenAt === null) {
      hiddenAt = performance.now(); cancelAnimationFrame(request); request = 0;
    } else if (!document.hidden && hiddenAt !== null) {
      started += performance.now() - hiddenAt; hiddenAt = null;
      const token = generation; request = requestAnimationFrame(time => tick(time, token));
    }
  }
  skipButton.addEventListener("click", skip);
  document.addEventListener("visibilitychange", visibility);
  return {
    play, skip, cancel, isPlaying: () => playing,
    destroy() {
      if (destroyed) return;
      destroyed = true; cancel();
      document.removeEventListener("visibilitychange", visibility);
      skipButton.removeEventListener("click", skip); region.remove();
    }
  };
}
