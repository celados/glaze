import * as stylex from '@stylexjs/stylex'

// Glaze foundation tokens. The model and its default values come from Fluid
// Functionalism (FF) — app/globals.css, lib/shape-context.tsx,
// lib/size-context.tsx, lib/font-weight.ts and lib/springs.ts at the revision
// pinned in verification/fluid/upstream.json (docs/fluid-port.md). Defaults are
// the light / rounded / default-size / Inter values; the stock themes are one
// module per group: themes.stylex.ts (modes), elevation.stylex.ts (shadows and
// surface scopes), shapes.stylex.ts, sizes.stylex.ts, brand-roles.stylex.ts and
// the generated brands/<id>.stylex.ts and grays/<id>.stylex.ts.
//
// Every visual decision a theme (or the Explorer theme customizer) may tune is
// a variable in one of these groups, never a component literal. Values that are
// deliberately independent of the theme are named in `fixed` below.
//
// FF writes colors once as light-dark(); Glaze keeps explicit light and dark
// themes, so dark is a theme a region can pin. The generated `system` themes
// (system-themes.stylex.ts and the brand and gray modules) are FF's form: both modes as light-dark(), following
// the element's `color-scheme` (viteOptions() keeps
// light-dark() native in a consumer build).

/**
 * The page's neutral values (light by default): what `colors` reads on the
 * page ground. Stock mode and gray bundles (`themes`, `grays/<id>.stylex`,
 * `grayRoles`) theme this group, never `colors`; `pageRoles`
 * (page-roles.stylex.ts) maps `colors` onto it, so a popup or card that
 * applies `pageRoles` on its own element reads the nearest palette whatever
 * ground it opens from (docs/color-regions.md). Status colors are Radix scales
 * with roles in status.stylex.ts.
 */
export const palette = stylex.defineVars({
	scheme: 'light',
	background: '#FAFAFA',
	foreground: '#171717',
	card: '#FFFFFF',
	cardForeground: '#171717',
	muted: '#F4F4F5',
	mutedForeground: '#737373',
	accent: '#E5E5E5',
	accentForeground: '#171717',
	selected: '#D4D4D4',
	// Unchecked box border while its row is hovered or focused (FF neutral-400 /
	// dark neutral-500): the resting `border` darkened one step.
	borderStrong: 'oklch(70.8% 0 0)',
	// FF mixes --border from --foreground; the mix is resolved per theme here.
	border: 'color-mix(in oklab, #171717 12%, transparent)',
	ring: '#E5E5E5',
	input: '#E5E5E5',
	// Tint direction: black in light, white in dark. `overlayInk` is the color
	// (mix it: `color-mix(in srgb, <overlayInk> 8%, transparent)`); `overlay` is
	// the same ink as an rgb triplet, kept for `rgb(<overlay> / alpha)` callers.
	// The system themes cannot express a triplet, so Glaze reads only overlayInk.
	overlay: '0 0 0',
	overlayInk: '#000000',
	hover: 'rgb(0 0 0 / 0.04)',
	active: 'rgb(0 0 0 / 0.07)',
	tint: 'rgb(0 0 0 / 0.08)',
	tintHover: 'rgb(0 0 0 / 0.065)',
	// Scrim behind modal dialogs and drawers (FF: black/40, black/80 in dark).
	scrim: 'rgb(0 0 0 / 0.4)',
	checkerA: '#bbbbbb',
	checkerB: '#ffffff',
	// FF `bg-accent/20` (dark: `dark:bg-accent/12`): the open-row tint of Accordion.
	accentTint: 'color-mix(in oklab, #E5E5E5 20%, transparent)',
	// FF `bg-selected/50 dark:bg-accent/40`: the compact Slider's value fill.
	selectedFill: 'color-mix(in oklab, #D4D4D4 50%, transparent)',
})

/**
 * Neutral semantic and interaction colors: the roles components read. Always a
 * mapping: the defaults (and `pageRoles`) are the `palette`; a ground
 * (`@celados/glaze/tokens/regions`) maps them onto its brand's ink pairs.
 */
export const colors = stylex.defineVars({
	scheme: palette.scheme,
	background: palette.background,
	foreground: palette.foreground,
	card: palette.card,
	cardForeground: palette.cardForeground,
	muted: palette.muted,
	mutedForeground: palette.mutedForeground,
	accent: palette.accent,
	accentForeground: palette.accentForeground,
	selected: palette.selected,
	borderStrong: palette.borderStrong,
	border: palette.border,
	ring: palette.ring,
	input: palette.input,
	overlay: palette.overlay,
	overlayInk: palette.overlayInk,
	hover: palette.hover,
	active: palette.active,
	tint: palette.tint,
	tintHover: palette.tintHover,
	scrim: palette.scrim,
	checkerA: palette.checkerA,
	checkerB: palette.checkerB,
	accentTint: palette.accentTint,
	selectedFill: palette.selectedFill,
})

/**
 * The brand's 12-step color scale, Radix Colors' model
 * (https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale):
 * 1–2 app backgrounds, 3–5 component backgrounds (rest, hover, pressed or
 * selected), 6–8 borders (8 is the focus ring), 9–10 solid fills (rest, hover),
 * 11–12 text. `alpha*` are the same steps as translucent colors that keep their
 * look over any surface; `contrast` is the text color on step 9. The ground
 * pairs (`solid`, `tint` and their inks) are what a colored region
 * (`@celados/glaze/tokens/regions`) stands on.
 *
 * Unset (`initial`) by default: FF has no brand scale. A stock brand
 * (brands/<id>.stylex.ts, generated from @radix-ui/colors) or an app's own
 * scale sets every step for one mode; components never read these steps
 * directly, only the `brand` roles mapped onto them.
 */
export const brandScale = stylex.defineVars({
	step1: 'initial',
	step2: 'initial',
	step3: 'initial',
	step4: 'initial',
	step5: 'initial',
	step6: 'initial',
	step7: 'initial',
	step8: 'initial',
	step9: 'initial',
	step10: 'initial',
	step11: 'initial',
	step12: 'initial',
	alpha1: 'initial',
	alpha2: 'initial',
	alpha3: 'initial',
	alpha4: 'initial',
	alpha5: 'initial',
	alpha6: 'initial',
	alpha7: 'initial',
	alpha8: 'initial',
	alpha9: 'initial',
	alpha10: 'initial',
	alpha11: 'initial',
	alpha12: 'initial',
	contrast: 'initial',
	/**
	 * Ground pairs (docs/color-regions.md), generated per scale and mode under a
	 * WCAG contrast proof (src/palette/ground.js): the brand's solid ground (the
	 * first of steps 9–11 carrying an ink at ≥ 4.5:1) and its ink.
	 */
	solid: 'initial',
	/** The ink on `solid`: white, step 12 or step 1 (≥ 4.5:1). */
	onSolid: 'initial',
	/** `onSolid` moved toward `solid` as far as 4.5:1 allows. */
	onSolidMuted: 'initial',
	/**
	 * `solid`'s shade: black under a light ink, white under a dark one. A solid
	 * region's surfaces and tints move `solid` toward it, away from the ink, so
	 * `onSolid` and `onSolidMuted` read better on them, never worse.
	 */
	solidShade: 'initial',
	/** The tint ground: step 3. */
	tint: 'initial',
	/** The ink on `tint`: step 12 (≥ 7:1). */
	onTint: 'initial',
	/**
	 * Step 11 moved toward step 12 until it reads at 4.5:1 on `tint` and on
	 * step 4 (the tint region's `muted`).
	 */
	onTintMuted: 'initial',
})

/**
 * The page's brand roles: what `brand` reads on the page ground. Brand bundles
 * (`brandRoles` over a scale, `brandDefault`) theme this group; `pageRoles`
 * maps `brand` onto it.
 *
 * Two kinds of default. `accent`, `controlOn*` and `focusRing` carry FF's own
 * #6B97FF. The rest are unset (`initial`, a guaranteed-invalid value) and every
 * component reading one names its FF neutral fallback
 * (`stylex.firstThatWorks`), resolved where it sits, so it follows a scoped
 * mode: with no brand, Glaze is FF's ink-and-neutral look exactly. A brand
 * bundle sets them all from its scale (`brandRoles` in brand-roles.stylex.ts:
 * primary is step 9, soft is alpha 3, and so on); an app with its own palette
 * supplies a scale, not roles.
 */
export const brandPalette = stylex.defineVars({
	/** Brand fill for highlights and accents in extension components (step 9). */
	accent: '#6B97FF',
	/**
	 * Text and icons on `accent` (contrast). FF never sets text on its accent;
	 * where Glaze does, it takes FF's ink: #171717 reads 6.4:1 on #6B97FF,
	 * white 2.8:1.
	 */
	accentForeground: '#171717',
	/**
	 * Switch track (and other "on" fills) — FF hard-codes these in switch.tsx (9
	 * / 10).
	 */
	controlOn: '#6B97FF',
	controlOnHover: 'color-mix(in oklab, #6B97FF, black 8%)',
	/** The Switch thumb and other glyphs on a `controlOn` fill. */
	controlOnForeground: '#FFFFFF',
	/** Keyboard focus rings and outlines (step 8). */
	focusRing: '#6B97FF',
	/**
	 * Solid fill (step 9): Button `primary`, a checked checkbox or radio, the
	 * selected day, a complete step, a progress bar. Unset, FF's ink
	 * (`colors.foreground`), or the component's own FF look.
	 */
	primary: 'initial',
	/** Hovered solid fill (step 10). Unset, the component's FF hover. */
	primaryHover: 'initial',
	/** Text and glyphs on `primary` (contrast). Unset, `colors.background`. */
	primaryForeground: 'initial',
	/**
	 * Subtle tint (alpha 3): the highlighted (hovered or keyboard) row of a menu,
	 * listbox, select, combobox or checkbox group, a date range's hover span.
	 * Unset, the neutral `colors.hover`.
	 */
	soft: 'initial',
	/**
	 * Selected or pressed tint (alpha 4): a selected or checked row, a pressed
	 * Toggle, the selected subtle tab, a date range, the slider's value fill. One
	 * step over `soft`, as FF's `active` is over `hover`. Unset, the neutral
	 * `colors.active`.
	 */
	softActive: 'initial',
	/**
	 * Accent text (step 11): link-variant text, the current step, text on a soft
	 * tint that should read as brand. Unset, `colors.foreground`.
	 */
	text: 'initial',
	/**
	 * Accent border (alpha 8): a focused text field's ring. Unset,
	 * `colors.border`.
	 */
	border: 'initial',
})

/**
 * Brand roles: the public color customization surface. Components read these
 * (never the scale), each for one job, so choosing a brand recolors every
 * accent-tinted part together while neutral surfaces stay neutral. Always a
 * mapping: the defaults (and `pageRoles`) are the `brandPalette`; a ground or a
 * per-component `color` maps them elsewhere.
 */
export const brand = stylex.defineVars({
	accent: brandPalette.accent,
	accentForeground: brandPalette.accentForeground,
	controlOn: brandPalette.controlOn,
	controlOnHover: brandPalette.controlOnHover,
	controlOnForeground: brandPalette.controlOnForeground,
	focusRing: brandPalette.focusRing,
	primary: brandPalette.primary,
	primaryHover: brandPalette.primaryHover,
	primaryForeground: brandPalette.primaryForeground,
	soft: brandPalette.soft,
	softActive: brandPalette.softActive,
	text: brandPalette.text,
	border: brandPalette.border,
	/**
	 * The fill of a mark identified by its shape alone: a checked Checkbox, a
	 * Radio dot, a Progress or Meter bar, a Slider's range, a Rating's stars.
	 * Unset on the page, where those follow `primary` (else FF's look); a tint
	 * or solid ground sets it to the ground's ink, ≥ 3:1 against the ground
	 * where `primary` (a fill that carries a label) need not be.
	 */
	mark: 'initial',
	/** Glyphs on `mark` (a Checkbox's check). Unset, `primaryForeground`. */
	markForeground: 'initial',
	/**
	 * The pressed `primary` fill. Unset on the page, where a press mixes the
	 * fill toward the background (FF); a ground sets a fill proven ≥ 4.5:1
	 * against `primaryForeground`, as it does `primaryHover`.
	 */
	primaryActive: 'initial',
	/**
	 * The off state of a Switch: its track, the track under the pointer, the
	 * track's edge and the thumb. Unset on the page (FF's accent track and
	 * white thumb); a ground draws the off track as an outline of its ink with
	 * an ink thumb, ≥ 3:1 against the ground, where a fill near the ground
	 * would not read.
	 */
	controlOff: 'initial',
	controlOffHover: 'initial',
	controlOffBorder: 'initial',
	controlOffForeground: 'initial',
})

/**
 * An application's own neutral palette, in Radix Colors' gray-scale model
 * (https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
 * plus its page `background` and raised `panel` color. Unset by default:
 * Glaze's stock modes and grays never read it. `grayRoles`
 * (gray-roles.stylex.ts) are mode bundles that map Glaze's neutral `colors` and
 * `surfaces` onto it, in place of `themes.light|dark|system`; an app sets every
 * key once (light-dark() pairs for `grayRoles.system`), e.g. from the gray
 * scale of Radix's custom color tool, and keeps its exact ink, page and line
 * colors by writing them into the steps they play.
 */
export const grayScale = stylex.defineVars({
	/** The page (`colors.background`, surface 1). */
	background: 'initial',
	/** Cards and raised surfaces (`colors.card`, surface 3 and up). */
	panel: 'initial',
	step1: 'initial',
	step2: 'initial',
	step3: 'initial',
	step4: 'initial',
	step5: 'initial',
	step6: 'initial',
	step7: 'initial',
	step8: 'initial',
	step9: 'initial',
	step10: 'initial',
	step11: 'initial',
	step12: 'initial',
	alpha1: 'initial',
	alpha2: 'initial',
	alpha3: 'initial',
	alpha4: 'initial',
	alpha5: 'initial',
	alpha6: 'initial',
	alpha7: 'initial',
	alpha8: 'initial',
	alpha9: 'initial',
	alpha10: 'initial',
	alpha11: 'initial',
	alpha12: 'initial',
})

/** The 8-level surface ladder. Light: two color steps then flat white. */
export const surfaces = stylex.defineVars({
	surface1: '#FAFAFA',
	surface2: '#FCFCFC',
	surface3: '#FFFFFF',
	surface4: '#FFFFFF',
	surface5: '#FFFFFF',
	surface6: '#FFFFFF',
	surface7: '#FFFFFF',
	surface8: '#FFFFFF',
})

/**
 * Shadow ladder, paired 1:1 with surfaces. Light and dark recipes differ in
 * structure (stacked drops vs inset highlight + ring + drops), so the dark
 * ladder is a theme rather than a color swap.
 */
export const shadows = stylex.defineVars({
	color: 'rgb(0 0 0 / 0.06)',
	shadow1: '0 0 0 1px rgb(0 0 0 / 0.06)',
	shadow2: '0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06)',
	shadow3:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06)',
	shadow4:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06)',
	shadow5:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06)',
	shadow6:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06), 0 24px 24px -12px rgb(0 0 0 / 0.06)',
	shadow7:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06), 0 24px 24px -12px rgb(0 0 0 / 0.06), 0 48px 48px -24px rgb(0 0 0 / 0.06)',
	shadow8:
		'0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06), 0 6px 6px -3px rgb(0 0 0 / 0.06), 0 12px 12px -6px rgb(0 0 0 / 0.06), 0 24px 24px -12px rgb(0 0 0 / 0.06), 0 48px 48px -24px rgb(0 0 0 / 0.06), 0 96px 96px -48px rgb(0 0 0 / 0.06)',
	// The hairline drawn inside the box, for cards that must stay within their edge.
	shadow2Inset:
		'inset 0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06)',
	shadow3Inset:
		'inset 0 0 0 1px rgb(0 0 0 / 0.06), 0 1px 1px -0.5px rgb(0 0 0 / 0.06), 0 3px 3px -1.5px rgb(0 0 0 / 0.06)',
	// The selected pill of a segmented control (`layer.indicator`), outside the
	// ladder: shadcn/ui's Tabs trigger, a soft `shadow-sm` with no ring in light;
	// dark adds its `border-input` hairline (white 15%), drawn inset.
	indicator: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
})

/**
 * Raised surfaces relative to the substrate they open on (FF's Elevated +
 * SurfaceProvider). FF resolves `min(substrate + offset, 8)` through React
 * context; here each substrate level is a theme (`surfaceScope` in
 * elevation.stylex.ts) that re-points these roles, so a dialog applies its
 * scope and a menu inside it lands one step higher with no JS context.
 */
export const layer = stylex.defineVars({
	/** Offset 1: a card raised on its region, the composer (substrate 1 → surface 2). */
	raised: '#FCFCFB',
	/** Offset 2: dropdown / popover / select menu (substrate 1 → surface 3). */
	popover: '#FFFFFF',
	/** Offset 4: dialog / modal (substrate 1 → surface 5). */
	dialog: '#FFFFFF',
	/**
	 * Offset 3: the selected pill of a segmented control (surface 4). Its lift
	 * is `shadows.indicator`, the same on every surface.
	 */
	indicator: '#FFFFFF',
})

/**
 * The scaling unit (Radix Themes' `--scaling`, as a length): 1px at 100%. Every
 * length that scales (space, type, radius and the `size` density group) is
 * written `calc(<n> * unit)`, so one theme of this group (`scalings` in
 * scaling.stylex.ts: 90–110%) multiplies them all, and 100% is exactly the
 * pixel value.
 */
export const scaling = stylex.defineVars({
	unit: '1px',
})

// `n` px at the current scaling. A local helper: StyleX evaluates it at build time.
const px = (n: number) => `calc(${n}*${scaling.unit})`

/**
 * Corner radii by role. The first ten are FF's shapeMap; `rounded` is the
 * default and `pill` and `sharp` are themes. Menus opt out of pill in FF
 * (popover surfaces stay rounded), so they read the dedicated menu roles, which
 * the pill theme leaves at rounded values. `small`, `panel`, `sheet`, `mark`
 * and `kbd` extend the ladder for the extension layer (chips, cards, large
 * sheets, inline marks, keycaps), which FF has no role for. The radius levels
 * `none` / `small` / `large` (Radix Themes' radius scale) are themes too:
 * `shapes` in shapes.stylex.ts.
 */
export const shape = stylex.defineVars({
	item: px(8),
	bg: px(8),
	focusRing: px(10),
	merged: px(8),
	container: px(12),
	button: px(8),
	input: px(8),
	menuItem: px(8),
	menuFocusRing: px(10),
	menuContainer: px(12),
	small: px(6),
	// Combobox field glyph buttons, chips and a chip's remove: FF swaps these to
	// full capsules under pill (`rounded-md` / `rounded` → `rounded-full`).
	fieldButton: px(6),
	chip: px(6),
	chipRemove: px(4),
	panel: px(16),
	sheet: px(24),
	// Inline marks (inline code, value tags, small key hints), and the composer's
	// outlined Tab hint (input-message). Kbd's caps do not read `kbd`: FF keeps
	// its key cap at 2px under every shape (kbd.stylex.ts).
	mark: px(4),
	kbd: px(2),
	// Full-radius parts (switch track and thumb, slider and color-picker thumbs,
	// carousel dots) and the cap on a checkbox corner: a capsule everywhere but
	// `sharp`, which squares them (FF `rounded-none`). Not a scaled length.
	round: 'calc(infinity * 1px)',
})

/**
 * Density ladder (FF sizeMap + typeScale). `default` is 36px controls,
 * `compact` 28px; compact is a theme. Includes the Button and Switch geometry
 * FF keys off the size variant, so one theme moves every control. `heading`,
 * `footnote` is FF's `micro` role (keyboard caps, counters, tiny badges; single
 * line); `heading` and `micro` (a step below) extend it for the extension
 * layer.
 */
export const size = stylex.defineVars({
	control: px(36),
	segmentItem: px(28),
	segmentPad: px(4),
	text: px(13),
	px: px(12),
	itemPx: px(8),
	gap: px(8),
	icon: px(16),
	// Button: base padding, icon-side padding (4px closer than text), gap.
	buttonPx: px(16),
	buttonIconPx: px(12),
	buttonGap: px(6),
	// Switch track/thumb geometry and gesture extents.
	switchTrackWidth: px(34),
	switchTrackHeight: px(20),
	switchThumb: px(16),
	switchPillExtend: px(2),
	switchPressExtend: px(4),
	switchPressShrink: px(4),
	switchRowPy: px(8),
	// Select / combobox fields: minimum width, horizontal padding, the inner
	// row height (clear and chevron buttons, chips, the caret line), a chip's
	// remove button and glyph, and the chips field's vertical padding.
	fieldMinWidth: px(160),
	fieldPx: px(10),
	fieldInner: px(24),
	chipRemove: px(20),
	chipIcon: px(12),
	fieldPy: px(6),
	// Dialog max widths (sm / lg / xl), one notch narrower in compact regions.
	dialogSm: px(400),
	dialogLg: px(540),
	dialogXl: px(880),
	// Width of a side-anchored sheet (`placement` left/right), full width on
	// narrow screens.
	dialogSheet: `min(58vw, ${px(860)})`,
	// Checkbox square / radio circle: box, corner radius (checkbox only), tick
	// box and radio dot. FF steps all four down on the compact ladder.
	checkSquare: px(16),
	checkRadius: px(5),
	checkMark: px(18),
	radioDot: px(8),
	// Gap between an icon and a label that expands beside it (subtle tabs);
	// FF's compact 6px is its own value, not the 4px `gap`.
	labelGap: px(8),
	// Breadcrumb: the widest a link or menu crumb grows before its label
	// truncates (FF max-w-48, compact max-w-40).
	crumbMax: px(192),
	// Command menu (FF branches on the variant): search field height, gap and
	// inset, its line box; the tab/filter row's gap, inset and bottom padding;
	// group heading height and inset; key cap edge; footer height, gap, inset.
	commandInputHeight: px(48),
	commandInputGap: px(10),
	commandInputPx: px(16),
	commandInputLeading: px(24),
	commandTabsGap: px(8),
	commandTabsPx: px(10),
	commandTabsPb: px(8),
	commandHeadingHeight: px(28),
	commandHeadingPx: px(8),
	commandCapSize: px(18),
	commandFooterHeight: px(40),
	commandFooterGap: px(16),
	commandFooterPx: px(16),
	// Color picker: the tile in the popover trigger.
	colorTile: px(20),
	// Role-based type scale.
	display: px(28),
	heading: px(20),
	title: px(16),
	subtitle: px(14),
	body: px(13),
	caption: px(12),
	footnote: px(11),
	micro: px(10),
	// The line box of each text role (`text()`), whole pixels so a padded row lands
	// on the control ladder (8 + 20 + 8 = 36). FF's type scale (registry/default/lib/type-scale.ts);
	// heading and micro are ours. `footnote` is FF's `micro` (11/14, compact 10/12).
	displayLine: px(34),
	headingLine: px(28),
	titleLine: px(22),
	subtitleLine: px(20),
	bodyLine: px(20),
	captionLine: px(16),
	footnoteLine: px(14),
	microLine: px(12),
	// Accordion: vertical padding of a trigger row and the bottom padding of an
	// open panel (FF py-2 / pb-3; compact py-1 / pb-2.5).
	accordionPy: px(8),
	accordionPb: px(12),
	// Table cells: vertical padding, with `px` as the horizontal one. Together
	// with the line box it lands a row on the control ladder (36px / 28px).
	cellPy: px(8),
	// Sidebar rows: a menu button and a sub-menu button; FF h-8/h-7, h-7/h-6.
	navRow: px(32),
	navSub: px(28),
	// Table of contents: the distance between two bars of the rail and the
	// indent of a level in its open list (FF 10 / 12, compact 8 / 10).
	tocPitch: px(10),
	tocIndent: px(12),
	// Calendar day cell (FF `--cell-size`: 36px, 32px compact). A Calendar's
	// `cellSize` overrides it per instance.
	calendarCell: px(36),
	// The collapsed icon rail (`<Sidebar collapsible="icon">`): one `navRow`
	// square plus the group's 8px gutter on each side, so a 16px glyph centred in
	// the square lands on the rail's centre line (8 + 32 + 8). Compact keeps the
	// same gutter around its 28px row (8 + 28 + 8).
	sidebarIcon: px(48),
	// Badge: fixed height (not padding, so the trimmed label cannot shrink it),
	// inline padding, glyph gap and the dot of the `dot` variant.
	badgeHeight: px(24),
	badgePx: px(10),
	badgeGap: px(6),
	badgeDot: px(7),
	// InputCopy: vertical padding of the value and the action (FF py-2 / py-1).
	copyPy: px(8),
	// Card and Banner: the inset on all four sides, the 12/10px rhythm between a
	// card's parts (and a banner's glyph, text and actions), an inline card's
	// row padding, the corner dismiss glyph, the media tile glyph, the footer
	// button glyph and the banner's glyph, title line and the pull that lets a
	// 28px control sit on a one-line banner without growing it.
	cardPad: px(16),
	cardGap: px(12),
	cardInlinePy: px(14),
	cardMediaIcon: px(18),
	cardButtonIcon: px(14),
	dismissIcon: px(15),
	bannerIcon: px(20),
	bannerLine: px(20),
	bannerPull: px(4),
	// Description to the stacked actions row (FF mt-2; compact mt-1.5).
	bannerActionsGap: px(8),
	bannerDismissGap: px(8),
	// Thinking indicator: the morphing glyph's box (FF 20, compact 18).
	thinkingGlyph: px(20),
	// Input message (FF branches on the step): textarea and suggestion text, the
	// textarea's line box and padding, queued/suggestion row height and inline
	// padding, the send button's box and glyph, the Tab keycap height, and the
	// footer gap.
	composerText: px(14),
	composerLeading: px(20),
	composerPad: px(8),
	composerRow: px(32),
	composerRowPx: px(10),
	composerSend: px(28),
	composerSendIcon: px(19),
	composerKbd: px(18),
	composerGap: px(8),
	// AskUserQuestions: the card's inline padding (narrow, then >= 640px), the
	// header's top and bottom, the question region's bottom without a footer
	// (narrow, wide), the footer's bottom, an option row's minimum height and
	// vertical padding (inline, stacked), the chip cell and chip, the submit arrow,
	// and how far a free-text field bleeds past the content and its vertical padding.
	askPx: px(16),
	askPxWide: px(20),
	askHeaderPt: px(14),
	askHeaderPtWide: px(16),
	askHeaderPb: px(8),
	askBottom: px(10),
	askBottomWide: px(12),
	askFooterPb: px(8),
	askRowMin: px(40),
	askRowMinStacked: px(56),
	askRowPy: px(6),
	askRowPyStacked: px(8),
	askChipSlot: px(28),
	askChip: px(20),
	askArrowIcon: px(14),
	askFieldBleed: px(12),
	askFieldPy: px(10),
})

/**
 * Page rhythm: the nine-step space scale of Radix Themes (4 8 12 16 24 32 40 48
 * 64 px at 100%). FF writes its spacing as Tailwind's 4px grid, and this ladder
 * is exactly Tailwind's 1, 2, 3, 4, 6, 8, 10, 12 and 16, so the steps line up
 * with the spacing FF's own components use; the in-between 6, 10 and 14px FF
 * uses inside a control are component geometry (`size`), not rhythm. Apps use
 * these for gaps, padding and margins in their own StyleX; they scale with
 * `scaling`.
 */
export const spacing = stylex.defineVars({
	space1: px(4),
	space2: px(8),
	space3: px(12),
	space4: px(16),
	space5: px(24),
	space6: px(32),
	space7: px(40),
	space8: px(48),
	space9: px(64),
})

/**
 * The nine-step type scale, Radix Themes' model: `fontSizeN` with its paired
 * `lineHeightN` and `letterSpacingN`. The sizes are FF's own where FF defines
 * them (10 11 12 13 14 16 20 28 px: Glaze's `size` roles micro, footnote,
 * caption, body, subtitle, title, heading, display) and step 9 is Radix's 60px
 * hero. Line heights are the ones FF's type scale (type-scale.ts) pairs with
 * each size, whole pixels, and equal the `size` role lines: 10/12 is FF's
 * compact micro, 20/28 (heading) and 60/60 are ours. FF sets no
 * letter-spacing, so tracking is Radix's, by nearest size: slightly open for
 * the smallest, tightening as sizes grow. Sizes and line heights scale with
 * `scaling`; tracking is in `em` and does not. Family and weights stay in
 * `font`.
 */
export const typography = stylex.defineVars({
	fontSize1: px(10),
	fontSize2: px(11),
	fontSize3: px(12),
	fontSize4: px(13),
	fontSize5: px(14),
	fontSize6: px(16),
	fontSize7: px(20),
	fontSize8: px(28),
	fontSize9: px(60),
	lineHeight1: px(12),
	lineHeight2: px(14),
	lineHeight3: px(16),
	lineHeight4: px(20),
	lineHeight5: px(20),
	lineHeight6: px(22),
	lineHeight7: px(28),
	lineHeight8: px(34),
	lineHeight9: px(60),
	letterSpacing1: '0.0025em',
	letterSpacing2: '0.0025em',
	letterSpacing3: '0.0025em',
	letterSpacing4: '0em',
	letterSpacing5: '0em',
	letterSpacing6: '0em',
	letterSpacing7: '-0.005em',
	letterSpacing8: '-0.0075em',
	letterSpacing9: '-0.025em',
})

/**
 * Variable-font families and the sans weight axes. Glaze ships no font file:
 * `sans` names Inter, which the app loads (`@fontsource-variable/inter`, family
 * "Inter Variable"). Weights are font-variation-settings strings pairing wght
 * with a compensating opsz, so animating weight keeps advance width nearly
 * constant. The pairs are calibrated per family; a family theme must supply its
 * own.
 *
 * Inter axes: wght 100-900, opsz 14-32. opsz is a no-op unless the app loads
 * the wght+opsz face (`@fontsource-variable/inter/opsz.css`); without it the
 * weights still apply and text widens slightly with weight. The pairs are FF's
 * (registry/default/lib/font-weight.ts), calibrated on a corpus of 4-40
 * character labels at 13px against 400 at opsz 14: semibold holds within
 * ±0.4px, bold within ±0.7px.
 */
export const font = stylex.defineVars({
	sans: "'Inter Variable', 'Inter', system-ui, sans-serif",
	mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
	normal: "'wght' 400, 'opsz' 14",
	semibold: "'wght' 550, 'opsz' 18",
	bold: "'wght' 700, 'opsz' 25",
})

/**
 * The Fluid motion tiers (FF lib/springs.ts): per tier the enter spring as data
 * ("<duration s> <bounce>", resolved by JavaScript motion at animation start,
 * src/motion/fluid/springs.ts), its exit tween in seconds, the tier as a CSS
 * time, and the tier's spring curve as a CSS transition
 * (`<tier>SpringDuration`, the settle time, and `<tier>SpringEasing`, its
 * `linear()`), which every spring CSS runs reads (popup enters on
 * `data-starting-style`, the Switch thumb). They are the library's only spring
 * curves.
 *
 * Generated from the `fluidSpring` constants by `motionTokens()`. A theme
 * retunes a tier with `motionTheme()` (`@celados/glaze/tokens`), the same
 * entry, so every value of the tier moves together. A static
 * `stylex.createTheme(motion, …)` must restate every key of a tier it touches
 * from `motionTokens()`: retuning only the data string or the exit leaves the
 * CSS springs on the old curve (`scripts/lint-motion-themes.mjs` checks the
 * themes in this repository).
 */
// <generated motion tokens: scripts/generate-motion-tokens.mjs>
export const motion = stylex.defineVars({
	/** The `fast` enter spring: "<duration s> <bounce>". */
	fast: '0.08 0',
	/** The `fast` exit tween (ease-out), seconds. */
	fastExit: '0.06',
	/** The `moderate` enter spring: "<duration s> <bounce>". */
	moderate: '0.16 0',
	/** The `moderate` exit tween (ease-out), seconds. */
	moderateExit: '0.12',
	/** The `slow` enter spring: "<duration s> <bounce>". */
	slow: '0.24 0.12',
	/** The `slow` exit tween (ease-out), seconds. */
	slowExit: '0.16',
	/** CSS-transition tier used by hover/press color fades (FF duration-80). */
	colorFade: '80ms',
	/** A Progress bar's sweep, 2s (the old FF spinner-move rhythm). */
	loopDuration: '2000ms',
	/** A Progress ring's dash breathing, 4s (the old FF spinner-dash rhythm). */
	loopBreathDuration: '4000ms',
	/** The loading glyph's eased lap (FF spinner-turn, 1s). */
	spinnerDuration: '1000ms',
	/** The `fast` tier as a CSS time, for transitions that cannot spring. */
	fastDuration: '80ms',
	/** The `moderate` tier as a CSS time, for transitions that cannot spring. */
	moderateDuration: '160ms',
	/** The `slow` tier as a CSS time, for transitions that cannot spring. */
	slowDuration: '240ms',
	/** The `fast` spring's settle time, for CSS springs. */
	fastSpringDuration: '100ms',
	/** The `fast` spring curve as `linear()`, for CSS springs. */
	fastSpringEasing:
		'linear(0, 0.3669, 0.7258, 0.8966, 0.9637, 0.9878, 0.996, 0.9987, 1, 1)',
	/** The `moderate` spring's settle time, for CSS springs. */
	moderateSpringDuration: '200ms',
	/** The `moderate` spring curve as `linear()`, for CSS springs. */
	moderateSpringEasing:
		'linear(0, 0.1244, 0.3428, 0.5438, 0.698, 0.8064, 0.8786, 0.9252, 0.9546, 0.9727, 0.9837, 0.9904, 0.9943, 0.9967, 0.9981, 0.9989, 1, 1, 1, 1)',
	/** The `slow` spring's settle time, for CSS springs. */
	slowSpringDuration: '250ms',
	/** The `slow` spring curve as `linear()`, for CSS springs. */
	slowSpringEasing:
		'linear(0, 0.0554, 0.1787, 0.325, 0.4686, 0.5964, 0.7033, 0.7886, 0.8541, 0.9028, 0.9379, 0.9623, 0.9788, 0.9895, 0.9961, 1, 1.002, 1.0028, 1.003, 1.0027, 1.0024, 1.0019, 1.0015, 1.0011, 1)',
})
// </generated motion tokens>

/**
 * Colors that must not follow the theme: scrims over arbitrary content, the ink
 * of drop shadows painted on media, and pure white/black used on top of imagery
 * or brand art. Constants, not variables, so a theme cannot reach them.
 */
export const fixed = stylex.defineConsts({
	white: '#FFFFFF',
	black: '#000000',
	/** Backdrop behind modal sheets and drawers. */
	scrim: 'rgb(0 0 0 / 0.4)',
	/** Darkening over media thumbnails so overlaid controls stay legible. */
	mediaScrim: 'rgb(0 0 0 / 0.45)',
})

/**
 * Overlay stacking tiers. A popup (menu, select, popover, combobox, ...) opened
 * from inside a modal parent (dialog, drawer, sidebar sheet) portals to the
 * body beside it, so which of the two paints on top must not hang on document
 * order: popups sit above every modal surface (`modal` and the larger `z-index`
 * of the modal blocks), and a tooltip above the popups. Zag copies the
 * content's `z-index` onto its positioner, so a popup sets the tier on both.
 */
export const zIndex = stylex.defineConsts({
	/**
	 * Sticky chrome that leaves its component: a pinned banner, the peeking
	 * sidebar (FF `--z-sticky`).
	 */
	sticky: 30,
	/** The scrim behind a modal surface. */
	scrim: 40,
	/** A modal surface: dialog panel, drawer, sidebar sheet. */
	modal: 50,
	/** A popup opened from a page or from a modal surface. */
	popup: 200,
	/** A popup opened from a popup (the color picker's format menu). */
	nestedPopup: 210,
	/** A tooltip: above every popup, as it can describe a row inside one. */
	tooltip: 300,
})

export const media = stylex.defineConsts({
	reduced: '@media (prefers-reduced-motion: reduce)',
	mobile: '@media (max-width: 760px)',
})

export const metrics = stylex.defineConsts({ panelPadding: 20 })
