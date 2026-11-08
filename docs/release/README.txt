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

    the-others-return.html     The Others Return tutorial/opening
    wolves-of-winterfell.html  The Wolves of Winterfell story chapter
    winterfell-secrets.html    Winterfell Secrets story chapter
    got-visual.html            Combat animation workshop

All pages use the same printed local origin and included runtime assets. The
Winterfell chapters are directed story/exploration prototypes, not additional
tactical battles or final cast/class bindings. The workshop previews six combat
scenarios; it does not change campaign damage, rewards, experience or saves.

START, CONTINUE AND FINISH

Use the home screen to begin a new campaign or continue committed progress.
The White Walker opening is a four-lesson tutorial: Will's route/Back/Wait,
Waymar's target/forecast/attack, confirmed End phase, and Gared's escape.
The opening's fixed story outcomes are preserved; it grants no tactical XP.
Next waits for each required lesson and its animation.

The company then plays Signal Drill, Ridge Patrol and Beacon Road. Defeat all
opponents AND secure each beacon. Victory applies earned XP once; eligible
company members can promote along their defined paths before continuing.
Earlier XP/promotions carry forward. Each new encounter restores the whole
company's HP and care supplies, including knocked-out trainees. There is no
permanent death in this release. Retry/replay restores only the current
encounter's checkpoint and discards its attempt's rewards/promotions.
Finishing Beacon Road completes the campaign; the home/continue flow retains
the final company and permits replay without duplicating rewards.

TACTICAL CONTROLS

Select a blue unit, preview a blue reachable tile or its current tile, then
choose Attack, Care, Secure beacon or Wait. Back cancels uncommitted previews,
targets and forecasts. Confirmation/Wait commits movement and the action.
All ready units acting ends the player phase; End player phase can forfeit
unused actions after confirmation. Select red enemies to inspect their stats.
Enemy threat range shows possible reach, not a promise of AI choices.
Forest costs two movement; walls block movement. Care is adjacent, nonmagical
and uses finite supplies. Fixed loadouts and attack speed are visible.

Regular fights resolve an opening strike, one eligible living defender's
counter, then one follow-up for an attack-speed advantage of four or more.
Weapon range governs counters; an adjacent attack cannot be countered with
a bow whose minimum range is two. Death stops later strikes. Only the
initiator spends an activation; a reaction does not spend its defender's own
phase action. The forecast shows the actual predicted order and HP results.

This deterministic model uses no random hits/criticals, weapon durability,
inventory management or weapon triangle. It is the documented release-default
assumption, not a user-selected final ruleset or full FE7 mechanical parity.
The fixed class paths, numeric loadouts and anonymous prototype fighters are
the tactical company's gameplay roles; they do not assign classes/stats to story cast.

COMBAT PLAYBACK AND SAVES

Damage, supplies, XP and turns commit/save ONCE before animation. Skip/Escape
or Reduced motion shows the same result without applying gameplay again.
Load, New game, home navigation and reload cancel old callbacks safely.
Only committed state is saved; menus, planned moves and animation frames are
not serialized. Invalid saved data remains preserved for explicit recovery.
Storage failure is reported instead of claiming progress was saved.
Release saves are separate from the accepted earlier demo's saved run.

The two Winterfell chapters auto-resume their own passage checkpoints, separate
from the tactical saves. Chapter II continues from Wolves to Winterfell Secrets;
the final Secrets continuation returns to the tactical encounters. Restarting a
chapter affects that chapter only. Reloading Secrets during the climb restarts
from the ground, without retaining heard exchanges or ledges from that attempt.
A completed passage boundary is saved. Invalid story saves are kept until you
explicitly confirm replacement, and storage failures are reported.

RUN/TEST LIMITS AND CONTENTS

Use Chrome/Chromium for the closest previously verified browser engine.
The release acceptance record identifies additional engine coverage actually
completed. Physical Mac Finder/Gatekeeper launch, physical devices and direct
file opening must not be inferred from Linux or mobile browser emulation.
If Mac command execution is blocked, use the Terminal Node command above
without changing operating-system security settings.

Only the five built game/story/workshop entries, runtime code/styles/art,
this README, credits,
required notices and local launcher files are included. No ROM, raw art pack,
source master, gallery, credentials or player save is included. Read CREDITS.txt
and licenses/. This is a private local handoff; no public Release/deployment
or repository visibility change is implied. Keep the repository private.
