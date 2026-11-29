---
version: 1
slug: "app-logs-page-tsx"
primary_target: "app/logs/page.tsx"
related_targets: ["app/station.tsx","app/top-bar.tsx"]
---

# Surface: Logs (app/logs/page.tsx)

Mode: Operate. One page: a detailed, filterable record of every station and catalog event.

Audience and job: workshop staff and the manager auditing what happened and when, and checking Gemini's matches against the item's reference photo. Events: registrations, scans (+1), unknown objects, catalog changes (photo added, count adjusted, edited, deleted), manager log cleared. Replaces the station's Recent panel.

Memorable moment: opening a scan row shows the captured photo beside the item's reference photo with Gemini's confidence.

Unresolved: none.

## Direction contract

THESIS: The log is the station's paper trail: every event is one dated row with its photo and the exact second it happened. Refuses the category default of a vague activity feed of cards with only relative times.

OWN-WORLD: The incumbent Photo Booth system: black bar, light steel ground, white table surface with hairline rows, Courier Prime for timestamps, counts and confidence, Archivo Black for the title and day headers. Curtain red only for unknown objects and deletions, green for +1 scans, neutral outlines for other changes.

STORY: The visitor filters by type, date or search, reads exact times, opens a row to compare capture and reference photos with confidence and what Gemini saw, then jumps to the item, the station to register an unknown, or the manager chat.

FIRST VIEWPORT: Title with event counts; toolbar with search, type chips with counts and a date range; a table grouped by day with columns time (HH:MM:SS), type badge, photo, item, details summary. An expanded row spans the table with the two photos side by side and a fact list.

FORM: Day-grouped list table with expandable rows. seed: none (pinned) "kinda like a list catalog but more detailed: track exactly the time etc, and whether its a register or scan, and the details on it ... shift the recent as logs"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
