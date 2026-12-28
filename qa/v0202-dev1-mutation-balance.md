# 0.20.2-dev.1 — repeated-mutation balance

Baseline: stable 0.20.1 (94c14ce). Scope: Third Eye and Alien Flesh only. No changes to weapons, enemy scaling, damage formulas, sanity costs, other mutations, mission objectives, late twin bosses, or public Pages.

## Decision
Each mutation retains its original first five selections. Eye base damage bonus per pick: 10% for picks 1–5, 7% for 6–10, 4% thereafter. The total is doubled only while current sanity is below 10. The price remains 20 sanity per selection and bonuses remain additive with artifacts and other base modifiers. Flesh: +35 max HP and up to 35 healing on picks 1–5, +30/+30 on 6–10, +15/+15 thereafter. Original speed loss 15, minimum 90; no new cap and no changes to evolution eligibility. Cards show the actual next value, separate sanity price, and pause shows cumulative effects.

| Repeated picks | Eye above/equal 10: old → new | Eye below 10: old → new | Max HP only Flesh (base 100): old → new |
|---:|---:|---:|---:|
| 0 | 0% → 0% | 0% → 0% | 100 → 100 |
| 3 | 30% → 30% | 60% → 60% | 205 → 205 |
| 5 | 50% → 50% | 100% → 100% | 275 → 275 |
| 8 | 80% → 71% | 160% → 142% | 380 → 365 |
| 19 | 190% → 121% | 380% → 242% | 765 → 560 |

80 controlled real-engine fixtures (10 counts × 4 sanity states × 2 mutations). At 19 Eye, an evolved rifle's raw 40-damage hit at sanity 90/0 is 88/171 vs baseline 116/240; at 8 stacks 68/121 vs 72/130. Incoming raw 20 damage is 20 at sanity 90, 30 at zero in both builds. At 0/1/2/3/4/5 stacks all combat parameters exactly matched; speed and evolution matched all stacks.

## Paired simulated runs (not human play)
Actual game engine at fixed 0.025 s step; same deterministic seeds independently in both versions, no hand-granted mutations or XP. 24 matched runs: rifle/shotgun × eye-focused/flesh-focused/tech-focused × near/far movement targets (90/162 units) × 2 seeds. Auto policy chooses visible upgrade card title (not description), navigates, attacks, loots and dodges. Simulated 20-minute farming window, including normal late enemy pressure and 10-minute twins. Survival to 5m: 16/24 → 16/24; 10m: 14/24 → 14/24; 20m: 8/24 → 8/24. All 8 tech-control runs byte-identical. Both twins cleared in 12 runs each. R/eye survivors 4/4 → 4/4; S/eye 1/4 → 1/4. Two S/flesh far runs survived 20m in both; late max HP 975→870 and 1015→930. Speed penalty remains real: R/flesh runs died at 161–364 s in both.

Separate 6 matched natural late evacuation routes (farm until 440 s, then actual objectives and escape), baseline and final 6/6 escaped. R/eye at 535.25/523.70 s → 525.60/589.23; S/flesh at 641.35/576.20 s → 641.35/576.20 with remaining HP 25/215 → 10/200; R/tech 565.25/556.38 s exactly unchanged. Not all automated paths reflect human choices; tests are a small sample, not a balance guarantee.

Rejected sharper options: Eye 10/6/3 after 3/8 selections caused one R/eye 20m survivor to die at 320.48 s; 10/8/4 after 3/8 lost another near-policy run at 287.73 s. Flesh 35/25/15 after 3/8 lost the borderline S/flesh evacuation at 615.5 s (baseline finished 641.35 s). The final, gentler thresholds preserve those outcomes while flattening long-run scaling.

Regression: 19 real card selections of each mutation, next-pick UI, exact 9.99/10 boundary, additive artifacts, healing and speed minima, first-pick evolutions, feedback with correct actual HP increase, restart and existing tests.
Limitations: deterministic bot, controlled fixture hits and desktop Chrome with mobile viewport emulation, no physical iOS/Android or new human full run. Public release intentionally unchanged.
