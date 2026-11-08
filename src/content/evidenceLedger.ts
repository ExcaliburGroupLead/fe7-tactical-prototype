import type { EvidenceEntry } from "../rules/types";

export const evidenceLedger: EvidenceEntry[] = [
  {
    rule: "exact-rng-sequence",
    status: "unresolved",
    source: "Serenes Forest documents FE6-FE12 2RN probability behavior, not FE7's exact RNG stream consumption.",
    test_scenario: "Repeat identical save-state combats with cursor movement and action variation to detect consumed RNG calls.",
    decision: "Use deterministic seeded 2RN probabilities for v1.",
    deviation: "Exact FE7 RNG sequence fidelity is deferred until controlled observations are approved."
  },
  {
    rule: "rescue-aid-equality",
    status: "confirmed",
    source: "FE7 US mGBA 0.10.5 runtime: docs/reference/fe7-us-observations.json, REF-RESCUE-03-aid-14/15. Isolated CanUnitCarry routine probes with controlled Con; not a command-menu test.",
    test_scenario: "Aid 14 permits Con 14 and rejects Con 15 in the FE7 CanUnitCarry routine.",
    decision: "Allow Aid >= target CON.",
    deviation: null
  },
  {
    rule: "poison-and-terrain-order",
    status: "unresolved",
    source: "Terrain healing and poison are independently documented, but their exact same-phase ordering needs observation.",
    test_scenario: "Place a poisoned unit on a fort at low HP and record start-of-phase HP change and status countdown.",
    decision: "Reject phase transitions involving statuses until timing, damage and expiry are validated.",
    deviation: null
  },
  {
    rule: "ai-target-tie-breaks",
    status: "unresolved",
    source: "FEUniverse AI research documents internal profiles and tie-breaks, but per-chapter profile mapping still needs validation.",
    test_scenario: "Place equidistant targets with different HP, defenses, and deployment order; record enemy choices across profiles.",
    decision: "Ship only named simple profiles until each behavior is verified.",
    deviation: "No undocumented profile is labeled exact FE7 AI."
  },
  {
    rule: "ordinary-combat-and-physical-miss",
    status: "confirmed",
    source: "FE7 US Eliwood Normal Chapter 11, mGBA 0.10.5. REF-COMBAT-01 through REF-COMBAT-06 in docs/reference/fe7-us-observations.json.",
    test_scenario: "Sword versus axe on plains: 10 damage/100 hit/2 crit versus 5 damage/45 hit/0 crit. At range two, Javelin forecasts 9 damage/51 hit/2 crit; its observed miss preserves 20 uses and permits no melee counter.",
    decision: "Retain the ordinary formulas, physical-miss durability rule and range-based counters; keep exact RNG-stream fidelity deferred.",
    deviation: null
  },
  {
    rule: "ordinary-followup-and-last-use",
    status: "confirmed",
    source: "FE7 US runtime, controlled Speed and durability setup: REF-COMBAT-07-as-gap-3/4 and REF-COMBAT-08-last-use-no-followup.",
    test_scenario: "An ordinary AS gap of 3 gives one strike, 4 gives two; a one-use sword breaks after the first successful strike and prevents the follow-up.",
    decision: "Gate ordinary follow-ups at AS difference >= 4 and prevent later rounds with a broken weapon. The observed Brave-pair exception is tracked separately.",
    deviation: null
  },
  {
    rule: "trade-commit-and-back",
    status: "confirmed",
    source: "FE7 US normal-input captures REF-FLOW-02/03/04 and EXT-TRADE-01/02 in docs/reference/fe7-us-extended-observations.json.",
    test_scenario: "Open Trade and exit without an exchange, then cancel movement. Repeat with a real exchange: commands remain available, but Back ends Eliwood's action and preserves the exchange.",
    decision: "Back after committed Trade ends a foot activation, or enters Canto for an opted-in rider with movement remaining. The exchange and pre-action movement remain committed.",
    deviation: "Repeated and multi-partner Trade remain unvalidated. The normal browser UI exposes one confirmed exchange per activation; this prototype limit is recorded separately."
  },
  {
    rule: "mounted-rescue-canto",
    status: "confirmed",
    source: "FE7 US REF-RESCUE-01/02, REF-COMBAT-03/06 and EXT-CANTO-01 through 09. Normal input, plus explicitly labeled terrain, MOV, HP, inventory and carrier fixtures.",
    test_scenario: "MOV 8 minus two spent leaves six; a controlled forest destination spends four and leaves four. Exhausted Rescue ends. Back restores only a Canto preview. Mounted Drop and healing-item use enter Canto; Attack and Wait end.",
    decision: "Implement movement-only Canto, a Wait-only menu, retained budget and committed anchor after Rescue, Drop, healing-item use and Back after Trade for classes explicitly opted in.",
    deviation: "Take and other triggers remain separate. Flier/class-specific Canto mapping is not validated by these rider cases. The original encounter now includes Alder, an opted-in cavalier, and ordinary Rescue/Drop/Canto menus; these UI choices are not additional FE7 reference observations."
  },
  {
    rule: "carrier-skill-speed-and-drop",
    status: "confirmed",
    source: "FE7 US isolated routine probes REF-RESCUE-04 and REF-RESCUE-05-drop-phase-0/128.",
    test_scenario: "Carrier Skill 15 and Speed 11 become 7 and 5. Drop sets the passenger's ended flag only when its faction matches the current phase.",
    decision: "Retain floored carrier stat penalties and own-phase passenger action ending. Take has a separate partial observation; Give and carrier death remain unresolved.",
    deviation: null
  },
  {
    rule: "brave-pair-durability",
    status: "confirmed",
    source: "FE7 US EXT-BRAVE-01/02/03, RAM HP, weapon, rank and Speed setup followed by normal battle input.",
    test_scenario: "Brave Sword damage 14, target HP 60, AS gap 4. One or two uses give two attacks, counter 5 and target HP 32. Three uses give four attacks around the counter and target HP 4.",
    decision: "Finish the current Brave pair despite a break on its first strike; do not start a later round with the broken weapon or switch to a spare mid-exchange. Death still terminates combat.",
    deviation: null
  },
  {
    rule: "double-reaver-triangle",
    status: "confirmed",
    source: "FE7 US EXT-REAVER-00/10/01/11, controlled battle attributes and isolated BattleApplyWeaponTriangleEffect probes.",
    test_scenario: "Sword versus axe: neither reaver gives +1/+15; exactly one gives -2/-30; both give the ordinary +1/+15.",
    decision: "Apply the reversed doubled triangle only when exactly one weapon is a reaver. This is formula evidence, not complete item/menu eligibility validation.",
    deviation: null
  },
  {
    rule: "browser-support-scope",
    status: "intentional-deviation",
    source: "Original browser interface design; FE7 REF-FLOW-02/03/04 and EXT-TRADE-01/02 verify single exchanges, not repeated or multi-partner Trade sequences.",
    test_scenario: "Select an eligible ally, preview and cancel an exchange, confirm one exchange, retain ordinary commands, then use Back to finish or enter Canto. Confirm Rescue/Drop separately before commitment.",
    decision: "Expose explicit confirmation previews and one Trade exchange per activation in the normal UI. Keep Attack, Items and eligible Rescue/Drop commands after that exchange, and identify the additional-Trade limit in the interface.",
    deviation: "The extra confirmation previews and one-exchange UI limit are prototype choices, not claims about FE7 menu behavior. Carrier combat, Give, repeated Trade and unverified Canto class mappings remain unavailable. New own-phase Take uses a separate saved first-exchange allowance, confirmed by private Trade runs 42432309864/42432871128 for the own carried passenger and adjacent donor. Repeated Trade remains bounded; absent legacy markers retain their historical UI restriction."
  },
  {
    rule: "take-action-flow",
    status: "confirmed",
    source: "FE7 US EXT-TAKE-01/02 and private compact v2 run 42429876293, controlled carrier setup followed by normal Take input and isolated confirmation/cancel snapshots.",
    test_scenario: "Lowen takes Eliwood from Marcus, keeps ordinary commands, then enters Canto on Back. This does not establish every Take/Drop chain or Give prerequisite.",
    decision: "Implement the three-unit transfer with existing carrying links, retain commands and use the existing Back-to-Canto path. Compare both exact recorded outcomes through the shared controller.",
    deviation: "Six own-phase v2 cases confirm passenger position/acted correction on confirmation, not selection; donor/resources remain unchanged. Broader eligibility, other-phase passenger changes, Give and repeated transfers remain unresolved."
  },
  {
    rule: "take-inherited-bounds",
    status: "reasonable-inference",
    source: "Coordinator-approved bounded shared-rule specification, November 7, 2026; existing Rescue eligibility and finish-command/Drop rules. Not additional FE7 Take observations.",
    test_scenario: "Aid equality/one below, reciprocal links/no nesting/allies, atomic rejection, unchanged donor state and passenger HP/inventory; own-phase passenger relocates and ends only on confirmed Take, foot/exhausted receiver Back, Take-to-Drop, pure selection and committed save/Canto anchors in two trials.",
    decision: "Inherit Rescue capacity/alliance and common actor/adjacency checks; transfer reciprocal links; confirmed own-phase Take also updates passenger position/acted and grants one explicit first-exchange allowance. Retain commands and use existing Back/Drop completion; old saves without the optional marker remain unchanged.",
    deviation: "This is a provisional inherited contract pending reference cases, not verified full Take parity. Own-phase first Trade after Take is separately confirmed and implemented. Other-phase passenger fields/eligibility, Give and repeated Trade remain provisional; do not label complete action economy."
  }
];
