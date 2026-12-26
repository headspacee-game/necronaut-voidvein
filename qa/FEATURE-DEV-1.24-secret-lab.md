# DEV 1.24 — Secret laboratory V-07 (local prototype)

## Scope and design
- Branch feat/secret-laboratory, based on the DEV 1.23 revert; public main/docs not changed.
- Optional keycard in medblock, at world (-1326, 744). A player can win without picking it up.
- A successful normal evacuation banks the card, enabling laboratory access in the next run only; death/abandon loses unbanked progress. The browser profile stores independent booleans under necronaut-secret-lab-v1; corrupt/missing data defaults locked and storage denial reports failure.
- Secret room is a separate southwest extension to the existing hub, with physical door, navigation, visible signage, and 5 previous corridors unchanged. Locked world bounds stay as in DEV 1.23; unlocked world extends to y=1800.
- Null Archon, stationary chitin/cable cosmic horror, original code-drawn rough-pixel prototype (not generated raster). 1550 HP, 2 phases, telegraphed fixed-direction sweep, distance ring and radial spokes; exposure after attack, collision and dash protection respected. Enter deeply to initiate; retreat resets boss HP and clears cast. No ordinary kill or XP reward; defeat is once per run.
- A successful escape after defeating the Archon banks the archive and unlocks optional boarding protocol: shotgun instead of rifle at level 1; separate local score, never submitted to existing rankings.
- Normal run and public record formula unchanged, ordinary enemies continue pursuing during optional encounter.
- Preview: real Chrome guest desktop initial menu, briefing and live arena with locked lab rendered; 400×709 mobile emulation checked live HUD/pause (no cut-off seen). Console displayed repeated existing Canvas2D readback performance warnings, no errors in normal entry. Full visual secret-boss playthrough on physical phone not claimed. Boss balance/feel and art quality await manual playtest.

## Automated checks
- Original regression suite: 28/28.
- tests/secret-lab-smoke.cjs: PASS; missing/corrupt/denied storage, same-run access prevention, locked collision/nav, persistence on real exit hold, lost progress on death, one spawn, attack telegraphs/hits/dash, retreat reset, no duplicate reward, unlock and separate starter score, untouched normal victory.
- No publish/deploy; existing local game process left untouched.
