# Winterfell Secrets implementation plan

User authorizes implementation in the established format. No new approval gate. Initial implementation excludes browser/server control; the root later authorized a separate Chrome tab for bounded chapter QA. The existing server remains untouched.

1. Send exact 768×1152 tower geometry and local asset paths to art/root owners.
2. Write meaningful failing physics/listening tests, implement deterministic TowerController, and verify checkpoint, jump, grip, pause, fall and listening rules.
3. Add original chapter story and linear SecretsModel; test the playable gate, backtracking, accusation/outcome boundaries, pause and restart.
4. Render narrative scenes and the playable tower with Phaser. Import existing family/pre-fall Bran assets plus three new backgrounds. Use tested controller physics rather than Phaser-dependent game rules.
5. Adapt the existing responsive UI locally: narrative Previous/Next, visible climb controls/objective/listening cues, journal, audio, pause/settings, recovery, ending, replay and back link.
6. Add the HTML/Vite entry and a Chapter II link on the Wolves ending only. Preserve prior chapter runtime and FE7.
7. Run focused tests, full suite, TypeScript and build once assets/modules land. Report missing assets honestly. Run the authorized isolated Chrome keyboard/touch-emulated acceptance; record limitations precisely. Root owns final integration, remaining acceptance and Git operations.
