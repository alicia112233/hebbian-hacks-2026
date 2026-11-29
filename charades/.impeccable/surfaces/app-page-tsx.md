---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/charades.tsx","app/globals.css"]
---

# Surface: Charades booth (app/page.tsx)

Mode: Operate. One screen: record a 5-second action, read Gemini's guess, mark it, replay past rounds.

Audience and job: players acting in front of a webcam while others watch one laptop screen in a bright room; the team later reviews accuracy. Constraints: minimal copy (binding), few features, camera picker required, two resets (new round, clear history), history keeps video, guess, time and mark.

Memorable moment: the take develops into a four-frame strip while the actor performs.

Unresolved: none.

## Direction contract

THESIS: Each 5-second take develops into a photo-booth strip; Gemini's guess is stamped under it and history is a rail of strips. Refuses the category default of a grey dashboard with a camera card and a results table.

OWN-WORLD: Coin-op booth. Ink-black top bar, light steel-grey room ground, curtain-red booth panel around the live camera, white-bordered strips, chrome for secondary metal. Archivo Black for the guess and brand, Courier Prime for date/time stamps and score. Flat colour, drawn SVG icons, verdicts as a green or curtain-red outline on the strip.

STORY: The player picks the camera, presses Record, acts while four frames fill the strip, reads the stamped guess, taps Correct or Wrong, presses New round. Any strip replays its clip.

FIRST VIEWPORT: Black bar: brand left, camera select, score stamp, Clear history right. Left: red booth with the live feed and a four-frame strip column beside it; Record pill and timer stamp beneath. Right: white card with the clip replay, guess, stamp, Correct / Wrong, New round. Strip rail below.

FORM: Photo Booth Strip, my list position 1 (taken as the pick over the rolled position 5). seed:786632612d53a7e4

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
