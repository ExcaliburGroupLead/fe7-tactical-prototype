THE OTHERS RETURN — INTEGRATED PRIVATE BUILD

PLAY LOCALLY

Extract the WHOLE ZIP into its own folder. Node 24 must already be installed.
Open Start-Demo.command on a Mac, or run this from the extracted folder:

    node play-demo.mjs

Open the exact URL printed after "Demo ready:". Keep the Terminal window open.
Ctrl+C stops the server. To avoid opening a browser automatically:

    node play-demo.mjs --no-open

The launcher installs nothing, uses no account/API key and binds only to
127.0.0.1. It tries ports 5173 through 5183. A different browser/profile/port
has separate local saves. Use the same printed origin to resume a saved game.
It verifies all listed runtime hashes before serving; missing/changed/symlinked
files require a fresh complete extraction. It serves no directory listing,
reference ROM, development source, launcher, manifest or verification report.

INCLUDED PLAYABLE ENTRIES

The home entry is got-game.html. The same local package also includes:

    the-others-return.html     The Others Return opening cutscene
    wolves-of-winterfell.html  The Wolves of Winterfell story chapter
    winterfell-secrets.html    Winterfell Secrets story chapter
    got-visual.html            Combat animation workshop

All pages use the same printed local origin and included runtime assets. The
Winterfell chapters are directed story/exploration prototypes, not additional
tactical battles or final cast/class bindings. The workshop previews six combat
scenarios; it does not change campaign damage, rewards, experience or saves.

START, CONTINUE AND FINISH

Follow the story menu from The Others Return (White Walker cutscene) through
Wolves of Winterfell and Winterfell Secrets to the Castle Black tutorial.
Jon trains as a recruit before his vows. Practice movement/Wait, a real melee
forecast and attack, and End Turn. Lessons use neutral practice fixtures with
no story injuries, rewards, or class assignments. The first full fight, High
Road, is not included in this package. Company Trials remain separate.
Archived White Walker tutorial saves appear as an explicit resume choice; the
new cutscene, Castle Black, and Company Trials never migrate or overwrite them.

The original-rules campaign plays Eastern Watchpost, Ridge Patrol and Beacon
Road. Follow the briefing: defeat the enemy commander and keep Rowan alive.
Each original trial restores its starting company and equipment. Replay from
checkpoint restores that trial's starting state. The separate Company Trials
Progression edition carries earned levels, weapon experience, inventory and
remaining weapon uses. Promotion Practice is a separate menu entry.

TACTICAL CONTROLS

Select a blue unit, choose a reachable tile or its current square, and choose
an available action. Back cancels uncommitted movement and forecasts. Attack
confirmation or Wait commits the action. Available commands depend on the unit,
its equipment and position; the original controller supports inventory,
healing, Trade, Rescue and Drop. Mounted units may have remaining movement
after acting. End Turn asks before forfeiting unused actions. Enemy threat range
shows possible reach, not a promise of what the AI will choose.

The White Walker cutscene has scripted outcomes and no battle controls. In Company Trials, the
combat forecast shows damage per normal hit, hit and critical chances, and
eligible counters and follow-ups. It is not a guaranteed HP result. Confirm
attack resolves the exchange with the current battle rules, including misses,
criticals, weapon triangle and applicable weapon use. Defeat or a broken weapon
can stop later strikes. Cancel attack or Escape closes the forecast without
rolling or spending weapon uses. The neutral tactical company does not assign
rules or classes to the story cast.

Use Tab to reach controls, arrow keys on the map, and Enter or Space to select.
On touch screens, tap units, destinations and commands. Journal shows history.

COMBAT PLAYBACK AND SAVES

Damage, supplies, XP and turns commit/save ONCE before animation. Skip/Escape
or Reduced motion shows the same result without applying gameplay again.
Load, New game, home navigation and reload cancel old callbacks safely.
Only committed state is saved; menus, planned moves and animation frames are
not serialized. Invalid saved data remains preserved for explicit recovery.
Storage failure is reported instead of claiming progress was saved.
Release saves are separate from the accepted earlier demo's saved run.

Opening and Winterfell cutscenes resume their own passage checkpoints. The
default Winterfell Secrets continuation opens Castle Black. Old grid and
platform climbs remain explicit archive choices when their older saves exist;
the legacy platform climb still restarts from the ground if reloaded before a
committed passage. Castle Black saves finished drills, not the current cursor,
move or forecast. An unreadable tutorial checkpoint can be kept and the drills
played for this session without saving. Story, tutorial and Company Trials
progress stay separate.

RUN/TEST LIMITS AND CONTENTS

Use Chrome/Chromium for the closest previously verified browser engine.
The release acceptance record identifies additional engine coverage actually
completed. Physical Mac Finder/Gatekeeper launch, physical devices and direct
file opening must not be inferred from Linux or mobile browser emulation.
If Mac command execution is blocked, use the Terminal Node command above
without changing operating-system security settings.

Only the five built game/story/workshop entries, runtime code/styles/art,
this README, credits, required notices and local launcher files are included. No ROM, raw art pack,
source master, gallery, credentials or player save is included. Read CREDITS.txt
and licenses/. This is a private local handoff; no public Release/deployment
or repository visibility change is implied. Keep the repository private.
