# Continuous review after Wolfswood: victory-only cinematic boundary

This follows the approved Bran V rescue chapter and the post-Wolfswood story adapter from #8 at `9e3442e1c7b868f48390ff193913f26143366823`. It is a separate route integration after the source-only visual-lab diagnostic. No new combat, hostage mechanism, roster, XP, final art, loss policy, mechanics/class decisions, merge, or hosting.

## Actual admission

The live rescue board offers **Continue story only after a successful committed Secure Bran result** with both Bran and Osha alive. The story admission callback replays the actual saved rescue input tape using the existing engine; it also independently revalidates all four High Road escapes and the terminal post-High-Road briefing. It does not infer rescue from eliminating the foes, key presence, URL, a mutable flag, or a particular named rescuer. Robb and Theon success both admit the same story. A mounted rescue's Continue action also checks that its own canonical checkpoint still matches the durable bytes. If another tab replaces the saved victory (even with another valid successful replay), the stale mounted button cannot open the story. Reload allows the actual verified saved state to resume.

Post-rescue sequence gets its own `got-story:post-wolfswood:v1` ordered checkpoint. Existing #8's mandatory admission is backed by the actual replay; for a mounted sequence, exact earlier four prerequisite save bytes must still match as well as validating semantic success. The source checkpoint guard rechecks prior to every commit. Missing, invalid, denied prerequisite, stale or defeated rescue cannot silently jump forward; invalid existing story bytes are preserved. This is sequential localStorage protection, not an atomic lock or cryptographic anti-cheat.

## Approved story-only sequence

1. Bran is safe; Osha yields/is taken into custody.
2. Osha is brought back to Winterfell for questioning; no predetermined recruitment.
3. Tyrion V's separate Eyrie High Hall hearing; he requests trial by combat.
4. Later godswood duel (Catelyn VII, after the intervening Eddard X POV), narrated; Bronn defeats Ser Vardis Egen; no tactical battle or new engine rules, no attribution of Bran's attacker.
5. Tyrion and Bronn depart via Bloody Gate; saved cinematic ending, Journal and Return. No further encounter or story chapter adopted.

Existing Catelyn verified portrait/sprite and forest/courtyard art reused from unchanged strict allowlist. Missing Osha/Tyrion runtime faces and Hall/godswood/Gate blockout labeled explicitly. These are provisional story visuals, not final production art. No private source review page or dev entry is included in release.

## Acceptance

Local source overlay: 13/13 focused host/post-story tests, complete TypeScript, two real Firefox browser cases for forged/defeated/stale prerequisite chain and stale mounted rescue victory. Actual clean Firefox continuous opening through all four High Road escapes, the actual stock-engine Wolfswood rescue, explicit Continue, Osha surrender, two-tab stale post-rescue sequence, Winterfell, High Hall, separate godswood, Bloody Gate ending and reload/Journal passed in 1.4 min. Exact previously integrated build source for core/controller and story constants matched; local equivalent overlay is not an exact hosted CI claim. Added browser package denial for post-rescue review URL. Exact CI pending; physical touch/Safari not verified.
