---
type: Playbook
title: Fluid Functionalism upstream pin
status: active
description: >
  Which Fluid Functionalism revision Glaze ports from, and how to move the pin
  forward. FF is the design baseline, not a verification target.
when: Before bumping the FF revision or answering "which FF version is this?".
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-07T12:00:00+08:00 }
---

# Pin

[`verification/fluid/upstream.json`](../verification/fluid/upstream.json) is the single source:
[mickadesign/fluid-functionalism@8902526](https://github.com/mickadesign/fluid-functionalism/tree/89025268044ed9986d5c3bb1ace975ccb6355a0d)
(observed 2026-12-29), MIT. Its notice is shipped as
[`vendor/fluid-functionalism-LICENSE`](../vendor/fluid-functionalism-LICENSE). Provenance per
file is in [provenance](provenance.md#fluid-functionalism).

Glaze ports FF's Radix flavor (`registry/radix/*`) plus the shared
`registry/default/{lib,hooks}` modules. FF's site, docs pages, preset codes and
Base UI flavor are references only.

FF is the design baseline and Glaze no longer verifies against it: there is no reference
build, no Storybook Compare mode and no pixel diff (removed 2026-10-07 after porting drift
proved rare; Git history before that date has the reference app, `prepare-fluid-reference`
and the receipts of the pixel runs). Glaze's own defaults differ on purpose where noted in
[fluid-port](fluid-port.md).

# Moving the pin

To snapshot a revision locally, extract the tarball under `.scratch/`:
`curl -fsSL "https://codeload.github.com/mickadesign/fluid-functionalism/tar.gz/<rev>" | tar -xz -C .scratch/fluid --strip-components=1`.

1. Read upstream changes since the pin for every ported file (the table in
   provenance) and for `app/globals.css`, `lib/{springs,size-context,shape-context,font-weight}`,
   `motion-guidelines.md`.
2. Update `upstream.json`.
3. Token changes: update `src/styles/tokens.stylex.ts` and `themes.stylex.ts` together;
   `bunx vp run test:stylex-vars` checks motion defaults against
   `src/motion/fluid/springs.ts` and theme completeness.
4. Component changes: re-port per [fluid-port](fluid-port.md); review the affected
   stories in Storybook and run the semantics. Record a difference you
   keep with its cause.
5. Check `framer-motion` in FF's lockfile against Glaze's `motion`: diff
   `motion-dom/dist/es/animation/generators/spring.mjs` and the WAAPI support
   check. A change there can move every timeline frame.
6. Record the revision and date here.

# Sync 2026-12-29 (80c6f1f → 8902526)

65 upstream commits, nearly all FF's Guardrails page (its ESLint/Oxlint rules, PR #176) and what
those rules made FF fix in its own components. Taken on `chore/upstream-20261229` with the
#437 parity gaps and Harness 0.4 (fallow 4). Absorbed:

- Scroll fade: a scrolled region that stops overflowing (a filter leaves one row) is crisp again.
  Chrome keeps a finished scroll animation's last value, so the start range runs 10,000 times the
  fade and never finishes. `scroll-padding` is the fade's size, so a focused row stops clear of
  the mask. Tabs fade over 32px.
- InputCopy and InputMessage's send glyph crossfade; neither glyph waits for the other.
- Confirmation: the live region is there before the answer, so the answer is announced.
- QueuedStack: on touch, neither a tap's hover nor the Collapse button's own focus holds the stack
  open past Collapse.
- Toc: the stacking tier is on the rail's nav, so the open card rises over the page from a sticky
  or moved rail.
- InputMessage's remove badges are black at 90% with 2px strokes; the field error glyph is 2px.
- #437: Toolbar's frame never gets narrower than its items; `ToolbarButton` takes `trailingIcon`;
  Autocomplete's field has Input's 12px inset; Command's hairline sits under the 48px row and its
  groups are 4px apart; `eraser`, `link-2` and `redo-2` are in the icon set.

Not absorbed, with the reason:

- Guardrails (`@fluid/guardrails`): className rules for FF's React registry. Glaze's rules are its
  StyleX lint preset (`@celados/glaze/lint`); the site declares the page absent.
- Checkbox and Radio hover border as 40% of the foreground: Glaze keeps `borderStrong`, an opaque
  theme token a brand can set. The two match on FF's default surfaces and differ on a tinted one.
- ThinkingIndicator's hydration fix and the sidebar's first-paint active fill: Glaze's markup does
  not depend on reduced motion, and its sidebar rows draw their own active fill in the server HTML.
- The dropdown's bottom-only fade under a pinned search: Glaze's Menu has no search field, and
  Command and Combobox keep the field outside the scroller.
- DataTable's external link target and chevron stroke, `createElement("img")`, and FF's site changes.

# Sync 2026-12-18 (0a430b9 → 80c6f1f)

131 upstream commits, most of them FF's Icons page. Taken with UI SDK `0.1.0-beta.26` on `chore/upstream-20261218`, in batches `ff/controls`,
`ff/toc`, `ff/site-chrome`, `ff/ui-sdk`. Absorbed:

- Slider: hover is the mouse's alone (a tap or a pen leaves no hover bar; only a mouse move starts
  it, since Chromium synthesizes a mouse enter after a pen hover); on pips the hover preview's two
  ends sit at the fill edge and the bubble over the handle line.
- Card: an inline card led by its media tile insets it 14px (13px inside a framed group); CardMedia
  `accent` tints the tile and icon in `brand.accent` on a card with no hover fill. A standalone Card
  takes `orientation`.
- TableOfContents became `Toc` (#431, #342): the margin rail of bars that opens into the magnified
  section-link card, FF's line scroll spy (`createToc`) and `createHeadings`; the NavMenu-list look
  retired with no variant. Differences kept are in [fluid-port/toc](fluid-port/toc.md); the
  downstream migration in [downstream-migration](ui-sdk-migration/downstream-migration.md#toc-becomes-ffs-rail).
- Site: the narrow layout's floating bottom bar (page menu with search, settings), the settings
  panel as one sentence of editable words, the new-page dot for 30 days (dates derived from the
  release that first exported a page's module), the Toc page, home tile and the changelog's
  release rail; accepted by the site design oracle with deviations declared.
- Kbd: the key cap keeps 2px corners and 11px type under every shape and size, as FF's
  (`key-cap.tsx:7`: a literal `rounded-[2px]` and `--fs-micro`, which no size setting
  redefines). It used to follow `shape.kbd` (1px sharp, 0 none, 3px large) and the compact
  footnote (10px); the integration run's compact and sharp oracle passes caught it in ⌘K.
  The composer's outlined Tab hint still reads `shape.kbd`, where FF now draws a KeyCap.

- Kbd, Toolbar, NumberField and Autocomplete, FF's own since PR #173 (80c6f1f), on Glaze's existing
  UI SDK components: key caps draw ↵ Esc Space and arrows as symbols everywhere, `keys` takes an
  array or pre-drawn caps, `ShortcutPlatform` lets the server draw the request's platform (⌘ by
  default; the visitor's after hydration); Toolbar's `outline` frame (new default) and `ghost`, one
  gliding hover fill, separators 20px (16 compact) with 4px either side, `tooltip` and `shortcut`
  on ToolbarButton, `tooltipSide` at FF's 8px; NumberInput's steppers trail the value (Control,
  Decrement, Increment) with one shared hover fill that skips a button at its bound; Autocomplete's
  gliding highlight, semibold match, ↵ on the active row, ↓ hint, loading glyph after 150ms. The
  site pages for the four follow FF's (number-input is FF's number-field), the home bands 14–15
  and FF's `.bento-card-border` on every tile.
- Left to UI SDK, as its documented behavior: the shortcut syntax and listening (`useShortcut`),
  focus roving and group semantics, stepping, parsing and locale, inline completion by selection
  (End or → accepts) rather than FF's ghost text and Tab, boolean filtering (`filter="startsWith"`
  ranks by prefix), the scrub area's `touch-action: none`.
- Toolchain: vite-plus 1.11.1 with core 8.4.4001 (released the same day; the packed consumers
  resolve the newest).

Not absorbed, with the reason:

- The Fluid icon set (`icons-fluid.tsx`), the Icons page and its sidebar entry: Glaze's icons come
  from Sigil, and FF's components still default to Lucide.
- ShapeProvider's nested scope: Glaze's shape themes are StyleX classes and never publish a
  page-wide radius, so a nested theme already scopes its subtree.
- FF's `/demo` page and its changelog previews: Glaze's site has no `/demo`, and its changelog is
  built from releases.
- Tooltip's default `sideOffset` stays 4 (FF 8); only Toolbar's tooltips take FF's 8.

Motion: `motion` unchanged.

# Sync 2026-12-08 (1f71664 → 0a430b9)

19 upstream commits. Absorbed:

- Slider: the hover value glides from step to step where the steps sit at least 16px apart on
  average (`STEP_GLIDE_MIN_GAP`, both engines; an average, so a value list with one close pair
  still glides), on the fast spring; denser tracks keep the bubble that follows the pointer. With
  no room above, the gliding bubble sits below the track, as far from it as it sat above. FF does
  this with one Tooltip per step in a TooltipGroup; Glaze moves its one `aria-hidden` bubble
  (`data-glide`, `data-flip`, see [fluid-port/slider](fluid-port/slider.md)).
- DataTable pattern: press a row's box and drag down the boxes to select (or clear, starting on a
  checked box) the run it covers; a range, not a trail; the edge of the scroll box (clear of a
  stuck header) scrolls it; Escape, a cancelled pointer or a blur restore the selection; the
  pressed row answers on the press and its click is swallowed (`patterns/blocks/data-table/drag-select.ts`).

Not absorbed, with the reason:

- Table `fastSelection` and the merge-split `fast` spring: Glaze's selected-row fill is CSS and
  already follows at once.
- DataTable saved views and the remembered filters row: the pattern has neither.
- `next/link` dropped from the registry, changelog and craft wording: nothing to port.

Motion: `motion` unchanged.

# Sync 2026-11-27 (2bfb830 → 1f71664)

257 upstream commits, about 150 of them FF's new DataTable. Ported onto UI SDK in four batches
(branches `ff/hover`, `ff/controls`, `ff/content`, `ff/patterns`, merged in `chore/glaze-update`).

- Fluid hover: a selected item takes no part in hover (the nav menu no longer starts a session
  from the active route; the selected tab keeps full opacity); the tab pill never crosses the
  selected tab (`isItemBarrier`, a fresh session past it); rows sharing one hover sit 2px apart
  (menu, select, combobox, command, listbox, checkbox/radio groups, accordion, tabs); seam hold
  (the lit row stays lit across the seam, a seam click goes to it); a pointer entering the
  keyboard-lit row takes it over; `followScroll` (on for tables): rows scrolling under a resting
  pointer take the highlight.
- Controls: the spinner's two-arc eased 1s lap (Progress keeps the old 2s/4s rhythm on its own
  tokens); a busy button holds its rest fill; a button with an open popup holds the pressed look;
  Select and Combobox triggers hold the active fill while open (the old reason for resting at
  transparent, FF's inert page, is gone); one key cap design (18px, 2px radius, mono, 8% fill)
  with an inverted tone on tooltips; CommandItem `destructive`; Badge `ghost` and truncation; the
  card overlay's focus ring inset ("focus rings are never cut off").
- Content: FileThumbnail and ChatMessage take the AI SDK `RemoteFile`; InputMessage `status`
  takes the AI SDK values (`submitted` is busy, `error` holds the queue), `accept` of `""` or
  `*/*` takes any file, queue ids without `crypto.randomUUID()`; ThinkingSteps `running` and the
  header's `meta`.
- Patterns (`patterns/agents`): CodeBlock and Confirmation (new), MessageScroller's jump to
  latest, anchored turns and interruptible glide, QueuedStack's one shared tooltip per card.

Not absorbed, with the reason:

- UI SDK covers it: TooltipGroup (UI SDK tooltips already open instantly one after another),
  ContextMenu (`MenuContextTrigger`), typed dates (UI SDK's date input), the key-cap parsing
  helpers (`useShortcutHint`), the collision boundary.
- PopupShield and the held trigger: UI SDK owns outside interaction while a popup is open;
  hover behind an open popup is left to it.
- DataTable and the Table changes that serve only it (header-cell hover, merged selection fill,
  per-cell dividers, sticky cells, the empty state pinned to the visible box): Glaze's Table stays
  atomic; DataTable is its own item of its own, as a pattern.
- Button `shortcut`: Glaze's Button is a style function; a button with a shortcut is the
  primitive with `kbd()`. MenuItem `leading`, the dropdown search row (Glaze has no menu search).
- Site-only: the root `overscroll-behavior` (Glaze's reset sets none), `.typeset` sibling
  margins, playground and docs CSS, `data-keyboard-scope`, the sidebar-app demo page.

Motion: FF still depends on `motion` ^14.1.0; no change to compare.

# Sync 2026-11-09 (3699f84 → 2bfb830)

98 upstream commits. Absorbed:

- Tabs: FF removed its segmented Tabs and renamed TabsSubtle to Tabs. Glaze drops the `segment`
  variant; `subtle` is the default (manual activation), `underline` stays as a Glaze extension,
  SegmentGroup is the segmented control.
- Fluid hover lights only the item under the pointer; empty space puts it out and the next item
  fades in fresh; `nearest: true` keeps the old rule (gap clicks land nowhere without it); nested
  items pick the innermost. CardGroup loses axis and gap-click.
- Field, Input, Textarea, Checkbox: the Select trigger's hairline on every text field (`outlined`
  removed), flush labels, errors with a circle-alert icon, `FieldContent`/`FieldTitle`/
  `FieldSeparator`, `FieldRoot` orientation and choice cards, number stepper, file input,
  textarea growing to ten lines. FF's parts map onto the Ark-based Field (see
  [forms](fluid-port/forms.md)).
- Breadcrumb (new module) and `openOnHover`/`delay`/`closeDelay` on MenuTrigger. A hover-opened
  menu leaves focus where it was through `setOpen(open, { focus: false })`, added in
  `@celados/zag` celados.2; celados.3 also cancels a stale menu focus frame that sent focus to
  `<body>` when Escape followed an arrow key (upstream Zag defect, reported in
  chakra-ui/zag discussion #3430).
- Theming: `sharp` shape (1px radii, round parts square, popups follow), `shape.round`, accent
  derivation from `brand.accent`, Button `destructive`, busy buttons not dimmed, `zIndex.sticky`
  (FF's `--z-*` numbers are not adopted: Glaze's popup tiers stay above app chrome).
- ColorPicker named swatches under one fluid hover, Calendar-style selected cell, two-segment
  trigger with a real remove button; the polish pass (listed transitions, wrapping
  checkbox/radio labels, hit areas, TableEmpty, slider en dash, held height while nothing
  matches, `CommandMenuPlatform`); Select pointer-pick focus ring, compact slider settle, sidebar
  rail below the drawer breakpoint, Calendar today in UTC until hydration, `setPdfWorkerSrc`.
- Reveal skeletons wait 160ms and fade out from where they were; scroll dividers drop the end
  line as a last child; ChatMessage `entrance={false}` and layout motion only after entering.

Skipped: React render-perf stores (`activeStore`, `useFluidHoverSelect`), the standard-hover
install channel, accent presets and the site settings panel, Geist Serif, the Tiptap to-do
typography, changelog, showcase and demo chrome.

# Sync 2026-10-27 (7387f36 → 3699f84)

77 upstream commits, most of them FF's new Calendar and DatePicker. Absorbed: sidebar badges
and actions centered on the row's own height (`--row-h`) instead of one tuned offset; the
craft rules on whole-pixel layout above hover layers, highlights inside a masked wrapper's
stacking layer, and trimming invisible width sizers (Glaze's ghost copies already carry the
visible label's trim). Calendar and DatePicker replaced Glaze's own DatePicker
(#319, #321, #322, released in 0.29.0), on Zag's date-picker machine rather than FF's DayPicker v10 (React-only; the styled layer takes
Ark's Root props verbatim), together with FluidHoverHighlight's `fadeIn={false}` and the motion
tiers they add (calendar month `moderate`, date picker open `fast`). Skipped as site-only: the
heading font setting (Source Serif 4, Google Fonts), the animated og:video, playground and
preset generators.

# Sync 2026-10-23 (5ca7142 → 7387f36)

128 upstream commits. Absorbed in separate PRs: Reveal (new, shipped as plain CSS,
see [architecture](architecture.md)); the dropdown search field as a stop in the ring of
rows, keyboard highlights fading in place, the footerless command-menu hairline, no static
scroll-fade without scroll timelines, the iOS input-copy selection; the typography system
(paired line heights per role, weights reduced to normal/semibold/bold, solid secondary
text, banner and card adjustments). Skipped as not applicable: React-internal render purity
(refs, state resets, react-hooks lint), the `framer-motion` → `motion/react` rename, Base UI
1.9, `FluidProvider`/`useIcons`, Tailwind type tokens, the `.typeset` prose sheet and site
chrome (changelog, OG, Markdown docs, evals).

Motion: FF moved to `motion` 14.1.0; Glaze followed to 14.6 for `scopeMotion`. The `motion-dom` spring generator
changed only for overdamped (negative bounce) springs and inherited velocity, which FF's
tiers (bounce 0 and 0.12, time-defined) do not reach; the WAAPI support check is unchanged.
No timeline frame moves.
