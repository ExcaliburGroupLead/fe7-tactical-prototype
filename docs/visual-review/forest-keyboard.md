# Keyboard focus in the forest tutorial

In the original render, Tab could reach Waymar, but Enter removed the focused button and left its replacement (Other) unfocused. The UI now restores logical focus when a keyboard-focused tutorial control is rebuilt. It focuses the forecast summary, not Attack, on opening. Back returns to the map target, and the pause dialog returns to the same logical button; an unrelated masthead control keeps its own focus. The story and combat reducers are unchanged.

**Verified in Chromium 158 with the actual forest art.** Real Tab, Enter, Space and Escape cover Waymar → Other, open/close pause, forecast, explicit Back, reopen, and explicit Attack. Opening the forecast, or pressing Space on its summary, neither commits the attack nor advances the passage. The final Attack produces the authored parry and commits the expected checkpoint. The same focused route passed in a production build of the standalone prologue, seeded to the clash in an isolated profile; built query-gating, the existing two-height touch layout, and dev lab reset checks also passed.

The fixture does not replace a full earned-playthrough. The normal embedded release host, full release archive, physical keyboards on mobile, and other browser engines were not verified in this pass.
