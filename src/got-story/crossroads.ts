import { orderedCheckpoint } from "./orderedCheckpoint";
import { createCheckpointGuard } from "./checkpointGuard";
import type { StorySaveStorage } from "./persistence";
import "./crossroads.css";
import catelynPortrait from "../../assets/got-book-one/dialogue-portraits/catelyn.png";

export const CAMPAIGN_HANDOFF_KEY = "got-story:campaign-handoff:v1";
export const campaignHandoff = orderedCheckpoint(CAMPAIGN_HANDOFF_KEY, "castle-crossroads-high-road", 0, 3);
const passages = [
  { heading: "Crossroads Inn", speaker: "Narration", text: "At the inn at the crossroads, Catelyn Stark encounters Tyrion Lannister. She recognizes men sworn to the houses of the Riverlands." },
  { heading: "Crossroads Inn", speaker: "Catelyn Stark · adapted dialogue", text: "I ask the men loyal to my father to help take Tyrion into custody. The dagger found after the attack on Bran has been linked to him, and I intend to investigate." },
  { heading: "Crossroads Inn", speaker: "Narration", text: "The accusation is not proof. Catelyn takes Tyrion captive and the party sets out toward the Eyrie. An ambush threatens the travelers on the road." }
] as const;

/** Monotonic chapter progression, independent from the mutable practice slot.
 * Each action re-reads the durable current stage; stale or invalid bytes are
 * never replaced by a less advanced scene. This is sequential protection, not
 * an atomic browser lock. */
export function advanceCampaignHandoff(storage: StorySaveStorage, shown: number | undefined) {
  const guard = createCheckpointGuard(storage, CAMPAIGN_HANDOFF_KEY);
  const read = guard.load(campaignHandoff.load);
  if (read.status === "invalid" || read.status === "unavailable") return {ok:false as const, message:read.message};
  const index = read.status === "valid" ? read.checkpoint.passageIndex : undefined;
  if (shown !== index || index === 3) return {ok:true as const,index:index ?? 0};
  const target = index === undefined ? 0 : index + 1;
  const result = guard.write(store => campaignHandoff.save(store,target));
  return result.ok ? {ok:true as const,index:target} : {ok:false as const,message:result.message ?? "The handoff save could not be verified."};
}
export function mountCrossroads(container: HTMLElement, storage: StorySaveStorage, onReturn: () => void) {
  const panel = document.createElement("section");
  panel.className = "pov-card crossroads-card"; panel.dataset.testid = "campaign-handoff";
  container.append(panel);
  const load = () => campaignHandoff.load(storage);
  let result = load();
  if (result.status === "missing") { advanceCampaignHandoff(storage, undefined); result = load(); }
  function render() {
    panel.replaceChildren(); panel.onclick = null;
    const add = (tag: "h2" | "p", text: string) => { const node = document.createElement(tag); node.textContent = text; panel.append(node); return node; };
    const action = (caption: string, id: string, run: () => void) => { const btn = document.createElement("button"); btn.type = "button"; btn.dataset.testid = id; btn.textContent = caption; btn.onclick = run; panel.append(btn); return btn; };
    const journal = (count: number) => {
      const history = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "Journal · Crossroads"; history.append(summary);
      const list = document.createElement("ol");
      for (const passage of passages.slice(0,count)) {
        const item = document.createElement("li"); item.textContent = passage.speaker + ": " + passage.text; list.append(item);
      }
      history.append(list); panel.append(history);
    };
    if (result.status !== "valid") {
      add("h2","Campaign checkpoint");
      add("p", result.status === "missing" ? "The handoff has not been saved." : result.message);
      action("Retry saved handoff","campaign-retry", () => { result = load(); if (result.status === "missing") { advanceCampaignHandoff(storage,undefined); result=load(); } render(); });
      action("Return to story menu","campaign-return",onReturn);
      return;
    }
    const index = result.checkpoint.passageIndex;
    panel.dataset.campaignStage = String(index);
    if (index === 3) {
      const title = add("h2","High Road · Ambush briefing"); title.tabIndex = -1;
      add("p","Objective: get Catelyn's party to safety. Catelyn, Bronn, Tyrion and Morrec must each Escape at the marked exit. Defeating the raiders alone does not win.");
      add("p","Briefing saved. The tactical encounter is not part of this story-only build.");
      journal(3);
      action("Return to story menu","campaign-return",onReturn); title.focus();
      return;
    }
    const passage = passages[index];
    if (!passage) return;
    const title = add("h2",passage.heading); title.tabIndex = -1;
    const speech = index === 1;
    const exchange = document.createElement("div");
    exchange.className = "crossroads-exchange"; exchange.dataset.kind = speech ? "speech" : "narration";
    if (speech) {
      const portrait = document.createElement("img");
      portrait.src=catelynPortrait; portrait.alt="Catelyn Stark"; portrait.width=128; portrait.height=128;
      exchange.append(portrait);
    }
    const copy = document.createElement("div"); copy.className = "crossroads-copy";
    const speaker = document.createElement("p"); speaker.className = "crossroads-speaker"; speaker.textContent = passage.speaker;
    const dialogue = document.createElement("p"); dialogue.className = "crossroads-text";
    dialogue.textContent = passage.text; dialogue.setAttribute("aria-live","polite");
    copy.append(speaker,dialogue); exchange.append(copy); panel.append(exchange);
    const next = action(index === 2 ? "Continue to High Road briefing" : "Next","campaign-next", () => {
      const advanced=advanceCampaignHandoff(storage,index);
      if (!advanced.ok) { const notice=add("p",advanced.message); notice.setAttribute("role","status"); return; }
      result = load(); render();
    });
    panel.onclick = event => { if (!(event.target as HTMLElement | null)?.closest("button,summary,details")) next.click(); };
    journal(index+1);
    action("Return to story menu","campaign-return",onReturn); title.focus();
  }
  render();
}
