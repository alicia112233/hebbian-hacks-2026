---
name: Charades
description: Act it out for 5 seconds. Gemini guesses.
colors:
  curtain: "#a3162b"
  curtain-deep: "#7f0f20"
  correct: "#1d7a45"
  wrong: "#a3162b"
  chrome: "#c9cdd2"
  chrome-deep: "#8d9299"
  steel: "#2a2c2f"
  ink: "#111111"
  ground: "#e9eaec"
  paper: "#ffffff"
  muted: "#565a61"
  frame-empty: "#d9dadc"
  feed-black: "#1b1b1b"
typography:
  display:
    fontFamily: "Archivo Black, sans-serif"
    fontSize: "clamp(30px, 3vw, 46px)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "0em"
  headline:
    fontFamily: "Archivo Black, sans-serif"
    fontSize: "26px"
    fontWeight: 400
    letterSpacing: "0.04em"
  title:
    fontFamily: "Archivo Black, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    letterSpacing: "0.04em"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  stamp-lg:
    fontFamily: "Courier Prime, monospace"
    fontSize: "26px"
    fontWeight: 700
    fontFeature: "'tnum'"
  stamp:
    fontFamily: "Courier Prime, monospace"
    fontSize: "15px"
    fontWeight: 700
    fontFeature: "'tnum'"
  stamp-caption:
    fontFamily: "Courier Prime, monospace"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.2
  stamp-fine:
    fontFamily: "Courier Prime, monospace"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "'tnum'"
rounded:
  print: "2px"
  screen: "3px"
  control: "6px"
  panel: "8px"
  pill: "22px"
  pill-lg: "30px"
  circle: "50%"
spacing:
  xs: "6px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "28px"
  gutter: "32px"
components:
  top-bar:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    height: "72px"
    padding: "0 32px"
  brand:
    textColor: "{colors.paper}"
    typography: "{typography.headline}"
  camera-select:
    backgroundColor: "{colors.steel}"
    textColor: "{colors.chrome}"
    rounded: "{rounded.control}"
    height: "42px"
    padding: "0 12px"
  score-stamp:
    textColor: "{colors.chrome}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "42px"
    padding: "0 14px"
  button-ghost-danger:
    backgroundColor: "{colors.curtain}"
    textColor: "{colors.paper}"
  booth-panel:
    backgroundColor: "{colors.curtain}"
    rounded: "{rounded.panel}"
    padding: "20px"
  live-feed:
    backgroundColor: "{colors.feed-black}"
    rounded: "{rounded.screen}"
  rec-tag:
    backgroundColor: "{colors.curtain}"
    textColor: "{colors.paper}"
    rounded: "{rounded.print}"
    padding: "3px 8px"
  photo-strip:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.print}"
    padding: "8px"
    width: "128px"
  photo-strip-frame-empty:
    backgroundColor: "{colors.frame-empty}"
  button-record:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.pill-lg}"
    height: "60px"
    padding: "0 30px 0 24px"
  button-record-hover:
    backgroundColor: "#f1f1f2"
  button-record-recording:
    backgroundColor: "{colors.curtain-deep}"
    textColor: "{colors.paper}"
  button-record-disabled:
    backgroundColor: "#d9c2c6"
    textColor: "#5a3a40"
  timer-stamp:
    textColor: "{colors.paper}"
    typography: "{typography.stamp-lg}"
  round-card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "22px"
    width: "400px"
  guess:
    textColor: "{colors.ink}"
    typography: "{typography.display}"
  button-verdict:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "54px"
  button-verdict-hover:
    backgroundColor: "#f3f3f4"
  button-verdict-correct-pressed:
    backgroundColor: "{colors.correct}"
    textColor: "{colors.paper}"
  button-verdict-wrong-pressed:
    backgroundColor: "{colors.wrong}"
    textColor: "{colors.paper}"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: "44px"
    padding: "0 4px"
  button-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 18px"
  button-pill-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  mini-strip:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.print}"
    padding: "7px"
    width: "112px"
  mini-strip-current-caption:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  verdict-badge-correct:
    backgroundColor: "{colors.correct}"
    textColor: "{colors.paper}"
    rounded: "{rounded.circle}"
    size: "24px"
  verdict-badge-wrong:
    backgroundColor: "{colors.wrong}"
    textColor: "{colors.paper}"
    rounded: "{rounded.circle}"
    size: "24px"
---

# Design System: Charades

## Overview

**Creative North Star: "The Photo Booth Strip"**

Charades is built like a coin-op photo booth standing in a bright room. An ink-black marquee bar runs across the top. The room is a light steel-grey floor, and the live camera sits inside a curtain-red booth panel. Each 5-second take develops into a white paper strip of four frames, with Gemini's guess stamped under it in typewriter capitals. Finished strips collect in a rail of prints below the booth. Every surface stands for a booth material: curtain cloth, paper prints, chrome and steel metalwork, ink-stamped lettering.

The density suits an operating tool, not a page to read. There is one screen and only a few controls, and the targets are large enough for several people to read across a table. Colour is flat and opaque. Curtain red carries the booth and the moments that cost something; green appears only as a Correct mark. Type speaks in three voices: a heavy poster grotesque announces (the brand, the guess, Record), a bold typewriter face stamps (times, the timer, the score), and the system sans does the quiet work.

Motion is photographic. A white flash fires on each capture, frames develop up out of a blown-out white, and prints lift off the floor when you pick them. The system rejects the category default: a grey dashboard with a camera card beside a results table.

**Key Characteristics:**
- Ink bar, steel-grey floor, curtain-red booth, white paper prints, chrome metalwork.
- The strip is the unit: four frames plus a stamped caption, live in the booth and repeated as prints in the rail.
- Three type voices: Archivo Black in capitals, Courier Prime bold stamps, and the system sans.
- Flat colour throughout; only the prints in the rail cast a shadow.
- Radius follows material: prints are nearly square, controls are softened, panels are rounded, and push buttons are fully round.
- Drawn SVG icons with a 2.25 stroke and round caps, inheriting text colour.

## Colors

A booth palette. Ink, steel-grey floor and white paper are the neutrals. One curtain red owns the booth, chrome and steel are the metalwork, and a single green means Correct.

### Primary
- **Booth Curtain Red** (#a3162b): the booth panel around the live feed, the REC tag, the dot on the Record button, the replay progress bar, and the armed "Delete all" state of Clear history. Text selection and the caret also use it.
- **Deep Curtain** (#7f0f20): the Record button while recording, error copy in the round card ("Gemini didn't answer.") and the storage warning under the rail.

### Secondary
- **Correct Green** (#1d7a45): the pressed Correct button, plus the 3px ring and the circular badge on a print marked correct.
- **Wrong Red** (#a3162b): the pressed Wrong button, plus the ring and badge on a print marked wrong. By design it is the curtain red. It has its own token so that verdict styling can move independently of the booth.

### Tertiary
- **Polished Chrome** (#c9cdd2): metal on black. Used for the score stamp, the camera icon and chevron, the ghost button's hover border, and the time on the selected print's inked caption.
- **Brushed Chrome** (#8d9299): the ghost button's resting border on the bar, and the scrollbar thumb.
- **Booth Steel** (#2a2c2f): the camera select's plate on the ink bar.

### Neutral
- **Marquee Ink** (#111111): the top bar, all body text, the 2px verdict button border, the dark pill, the selected print's caption plate, and the default focus ring.
- **Steel-Grey Floor** (#e9eaec): the page ground that everything stands on.
- **Print Paper** (#ffffff): the live strip, rail prints, the round card, the Record button, the verdict buttons and the light pill. It is also the text colour on every dark or red surface.
- **Faded Stamp** (#565a61): secondary text. Covers time stamps, the history count, the "Guessing…" placeholder, and empty-state copy. It reads at about 5.8:1 on the floor and higher on paper.
- **Unexposed Frame** (#d9dadc): empty frame slots in the live strip, and the backing behind rail thumbnails.
- **Lens Black** (#1b1b1b): the live feed and replay screens and the camera error overlay, so video always sits on near-black.

### Named Rules
**The Curtain Rule.** Curtain red belongs to the booth and to the moments that cost something: recording, deleting, a wrong guess. It is never a page background, a link colour, or decoration outside those jobs.

**The Green Means Correct Rule.** Correct green appears only as a Correct mark: the pressed Correct button, a print's ring and a print's badge. There are no green success messages and no green icons anywhere else.

**The Chrome-On-Black Rule.** Chrome is metalwork, so it only sits on ink or steel: the bar, the camera select, the selected print's caption. On paper or the floor it fails contrast and stops reading as metal.

## Typography

**Display Font:** Archivo Black (with sans-serif). Weight 400 only, loaded through next/font as `--font-display`.
**Body Font:** the system UI stack (system-ui, -apple-system, Segoe UI, Roboto, sans-serif).
**Label/Mono Font:** Courier Prime 700 (with monospace). Weight 700 only, loaded through next/font as `--font-stamp`.

**Character:** a heavy poster grotesque in capitals, like the marquee lettering on a booth, set against a bold typewriter face like the date stamped on the back of a print. The system sans stays out of the way and carries buttons and messages.

### Hierarchy
- **Display** (400, clamp(30px, 3vw, 46px), 1.04): the guess on the round card. Uppercase, with balanced wrapping and breaks allowed anywhere so long guesses never overflow.
- **Headline** (400, 26px, dropping to 22px under 960px, 0.04em tracking): the Charades wordmark in the bar. Uppercase.
- **Title** (400, 20px, 0.04em tracking): the Record button label and the History heading. Uppercase.
- **Body** (400, 16px, 1.45): base text. Empty states and the camera message step up to 17px. The storage warning steps down to 14px.
- **Label** (600, 15px): ghost and text buttons. The camera select uses the same 15px at 400. Verdict buttons use 700 at 17px, and pills use 700 at 15px.
- **Stamp Large** (700, 26px, tabular figures): the countdown timer beside Record. The score in the bar uses the same face at 22px.
- **Stamp** (700, 15px, tabular figures): the time under the guess. The history count uses 16px. The REC tag uses 14px tracked to 0.1em.
- **Stamp Caption** (700, 13px, 1.2, uppercase): the guess stamped under a strip or print, clamped to two lines.
- **Stamp Fine** (700, 12px, 1.2, tabular figures): the time under a strip or print, in Faded Stamp.

### Named Rules
**The Three Voices Rule.** Archivo Black announces, Courier Prime stamps, and the system sans works. Archivo Black is always uppercase and is reserved for the brand, the guess, Record and section headings. Never add a fourth face, and never set the guess in the sans.

**The Stamp Rule.** Every number, time and count is Courier Prime 700 with tabular figures, so the timer and the score never jitter as digits change.

## Layout

**Desktop.** An ink bar at least 72px tall with 32px side gutters. The wordmark sits left and pushes the camera select, score stamp and Clear history to the right, with 16px gaps. Below the bar, the stage is capped at 1440px and centred, with 32px gutters and 28px of top padding. It is a two-column grid: the booth takes the fluid column, the round card is fixed at 400px, and the gap is 28px. The booth is a grid of its own. The 16:9 live feed sits beside a fixed 128px strip column, with gaps of 16px between rows and 20px between columns, and 20px of padding. Record and the timer span the full width beneath, 18px apart. The round card aligns to the top and does not stretch to the booth's height. The history rail follows at the same 1440px cap with 32px gutters, 32px above and 48px below. Its prints flow in a wrapping row with 20px gaps.

**Rhythm.** Small parts space at 6–8px (frame gaps, icon-to-label gaps). Parts within a region space at 16–20px. Regions space at 28–32px. Inside the round card, 18px separates guess, stamp and verdicts. The 1px hairline under the History heading (#cdcfd3) is the only divider in the system.

**At 960px and below.** The layout goes to a single column with 16px gutters and a 20px stage gap. The bar wraps, and the camera select takes a full second row. The booth stacks: first the feed, then the strip. The strip turns horizontal, with four 4:3 frames in a row and the caption on one line beneath; the caption is hidden while empty. Booth padding tightens to 14px.

**At 480px and below.** Clear history collapses to its trash icon, keeping the label for screen readers. When armed, it expands again to read "Delete all". Record stretches to fill its row. The rail becomes a three-column grid with gaps of 16px between rows and 12px between columns, and each print fills its cell.

### Named Rules
**The Strip Rule.** A strip is four frames and a stamped caption on white paper. Prints in the rail are always vertical. Only the live strip in the booth turns horizontal, and only on narrow screens.

## Elevation & Depth

The system is flat by default. The bar, the booth, the round card, every button and the live strip sit without shadows. Depth comes from opaque planes of colour: the ink bar over the steel-grey floor, the curtain panel, the paper card. The one exception is the history rail. There, the prints are physical objects lying on the floor: they carry a hairline lift at rest, and a deeper drop when hovered (rising 2px) or selected (rising 4px). The verdict ring is drawn as a 3px box-shadow spread, layered with the lift, so that ring and shadow animate as one property.

### Shadow Vocabulary
- **Lift** (`box-shadow: 0 1px 2px rgba(17, 17, 17, 0.14)`): a rail print at rest.
- **Lift Up** (`box-shadow: 0 12px 22px -8px rgba(17, 17, 17, 0.38)`): a rail print on hover or when selected.
- **Verdict Ring** (`box-shadow: 0 0 0 3px` in Correct Green or Wrong Red): an outline on a marked print, combined with Lift or Lift Up.

### Named Rules
**The Only Prints Lift Rule.** Shadows belong to the paper prints in the rail and nowhere else. Panels, the bar, the card and buttons stay flat, however important they are.

## Shapes

Radius follows material. Paper is nearly square: 2px for the live strip, rail prints and the REC tag, and 1px for a print's caption plate. Screens get 3px: the live feed and the replay. Metal controls get 6px: the camera select, the ghost button and the verdict buttons. Panels get 8px: the booth and the round card. Push buttons are fully round at half their height: 30px on the 60px Record button, 22px on the 44px pill. The Record dot, the REC dot and the verdict badges are circles.

Borders are few and functional: a 1px brushed-chrome outline on the ghost button, a 2px ink outline on the verdict buttons, and the single hairline under the History heading. Frames crop their image to fill. Captured frames are 4:3 (320×240), and the feed and replay are 16:9.

### Named Rules
**The Material Radius Rule.** Choose the radius by what the thing is: paper 2px, screen 3px, metal control 6px, panel 8px, push button fully round. There is no single global radius.

## Components

### Buttons
Push buttons are heavy and round. Panel buttons are outlined and sturdy. Bar buttons are thin metal.

- **Record (signature push button):** a paper pill (60px tall, 30px radius, padding 0 30px 0 24px) with a curtain-red 18px dot and an Archivo Black 20px uppercase label. Hover shifts it to #f1f1f2, and press scales it to 0.97. While recording, it turns Deep Curtain with a white dot and white text, and the label reads "Recording". When disabled, it uses a dusty rose plate (#d9c2c6) with #5a3a40 text and a #b98a92 dot. On mobile it stretches to fill its row.
- **Verdict (Correct / Wrong):** a pair in a two-column grid with a 10px gap, each 54px tall, with a 2px ink outline, 6px radius, paper fill, and a drawn check or cross plus a 17px/700 label. Hover tints to #f3f3f4. Pressed (`aria-pressed`), each fills solid with its verdict colour, border included, and the text turns white. Pressing the same verdict again clears it. While a guess is pending, the pair is disabled at 40% opacity.
- **Ghost (bar):** a transparent button on the ink bar, 42px tall and at least 142px wide, with a 1px Brushed Chrome outline, 6px radius, a white 15px/600 label and an 18px trash icon. Hover brightens the outline to Polished Chrome. Disabled sits at 45% opacity. Destructive actions take two presses: the first fills the button curtain red and changes the label to "Delete all" for 3 seconds, and the second commits.
- **Pill:** fully round, 44px tall, padding 0 18px, 15px/700, with an icon. It comes in two variants: paper on Lens Black for camera recovery ("Retry"), and ink on paper for the Gemini error ("Try again").
- **Text button (New round):** transparent and 44px tall, with an 18px icon and a 15px/600 label. Hover underlines it with a 4px offset. It is disabled during recording and guessing.
- **Focus:** a 3px ink outline offset 2px everywhere, switching to white on the ink bar and inside the curtain booth.

### Inputs / Fields
- **Camera select:** a 42px steel plate (6px radius, padding 0 12px) holding an 18px camera icon in chrome, a native select with white 15px text (capped at 260px and truncated with an ellipsis), and a 16px chevron. The native arrow is removed. Focus is shown on the whole plate (a 3px white outline through `focus-within`), not on the select. Options open as ink on paper. Under 960px the plate spans the full bar width on its own row.

### Navigation
- **Top bar:** an ink band at least 72px tall, with 32px gutters (wrapping, with 12px/16px padding, under 960px). Left to right: the wordmark (Archivo Black 26px, uppercase, 0.04em), then the camera select, then the score stamp, then Clear history. The score stamp is Courier Prime 22px in Polished Chrome, showing a check icon and correct/marked in tabular figures. The full "n correct of m marked" sentence is kept for screen readers only.

### Cards / Containers
- **Round card:** a paper panel, 400px wide on desktop, with 8px radius, 22px padding and no shadow. From top to bottom: the replay screen (16:9, Lens Black, 3px radius, with a 4px curtain-red progress bar along its bottom edge), the guess in Display, the time in Stamp, the verdict pair, and New round. Tapping the replay pauses it and shows a 40% ink scrim with a filled play icon. While Gemini is working, the guess slot shows "Guessing…" in Faded Stamp. The empty card holds a single centred line in Faded Stamp at 17px, with a 200px minimum height (120px on mobile).

### Booth Panel (signature)
The curtain-red panel (8px radius, 20px padding) holds the live feed, the live strip and the controls. The feed is a 16:9 Lens Black screen with 3px radius. While recording, a REC tag sits 12px from its top-left corner: curtain red, 2px radius, Courier Prime 14px tracked 0.1em, led by a white 8px dot. At each of the four capture moments, a white flash covers the feed (opacity 0.85 to 0 over 380ms). A camera error replaces the feed with a centred white message and a paper Retry pill on Lens Black. The timer stamp sits beside Record in white Courier Prime 26px, reading 00:05 and counting down.

### Live Photo Strip (signature)
A 128px paper column (2px radius, 8px padding, 8px gaps) with four stacked frame slots in Unexposed Frame. Each captured frame develops into its slot, starting from a blown-out, desaturated white (brightness 2.6, contrast 0.45, saturation 0) and clearing over 1100ms. When the guess arrives, it is stamped under the frames in Stamp Caption, with the time below it in Stamp Fine.

### History Rail Prints (signature)
Each round is a miniature strip print: 112px wide, paper, 2px radius, 7px padding, holding four 98px 4:3 thumbnails 5px apart over a caption plate with the guess (Stamp Caption) and the time (Stamp Fine). A marked print carries a 3px ring in its verdict colour, plus a 24px circular badge overlapping its top-right corner by 9px with a white 14px check or cross. Unmarked prints have neither. Hover lifts a print 2px onto Lift Up. The selected print (`aria-current`) rises 4px, and its caption plate inks over: ink fill, white guess, chrome time. The heading row pairs "History" in Title with the round count in Courier Prime 16px, above the hairline.

### Icons
Drawn inline SVG on a 24-unit viewBox: no fill, a 2.25 stroke in `currentColor`, round caps and joins. The play icon is the one filled shape. Icons are decorative (`aria-hidden`), and each sits beside a text label or an accessible name. Sizes are 14px (badges), 16px (chevron), 18px (bar and card actions), 20px (verdicts) and 30px (replay play). The set is check, cross, trash, new round, camera, chevron, play and retry.

### Motion
Every transition uses one curve, `cubic-bezier(0.16, 1, 0.3, 1)`: a fast start with a long, soft settle. Controls change in 160ms (colour, border, the Record press). Prints move in 220ms (lift, ring, caption inking). The capture flash takes 380ms and frame development takes 1100ms. Under reduced motion, the flash and development are removed and every transition is switched off.

## Do's and Don'ts

### Do:
- **Do** set every number, time and count in Courier Prime 700 with tabular figures (The Stamp Rule).
- **Do** set display type in Archivo Black uppercase. Track the wordmark, Record and section headings at 0.04em; leave the guess untracked with balanced wrapping.
- **Do** mark a verdict with a 3px ring in Correct Green or Wrong Red, plus a 24px circular badge carrying the drawn check or cross.
- **Do** choose the radius by material: paper 2px, screen 3px, metal control 6px, panel 8px, push button fully round.
- **Do** draw icons as inline SVG on a 24 viewBox with a 2.25 stroke, round caps and joins, and `currentColor`.
- **Do** keep chrome for metal on ink or steel, and white text for every curtain, ink and Lens Black surface.
- **Do** develop new frames out of white and flash the feed on each capture, and remove both under reduced motion.
- **Do** arm destructive actions on the first press (the button fills curtain red and the label says exactly what will happen) and commit on the second.
- **Do** keep labels to one or two words (Record, Correct, Wrong, New round, Clear history). Minimal copy is a binding brand commitment.

### Don't:
- **Don't** add shadows to panels, the bar, the card or buttons; only rail prints lift (The Only Prints Lift Rule).
- **Don't** use green anywhere except a Correct mark (The Green Means Correct Rule).
- **Don't** use curtain red as a page background, link colour or ornament outside the booth, recording, deleting and wrong states.
- **Don't** introduce a fourth typeface, set the guess in the system sans, or set Archivo Black in mixed case.
- **Don't** put chrome text on paper or the floor; it fails contrast there.
- **Don't** use gradients, textures or translucent glass. The booth is flat, opaque colour. The only translucent layers are the capture flash and the 40% ink scrim over a paused replay.
- **Don't** use icon fonts, emoji or text characters as icons.
- **Don't** turn rail prints horizontal; only the live strip turns horizontal, and only on narrow screens.
