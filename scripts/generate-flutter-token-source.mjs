#!/usr/bin/env bun
// Writes flutter/glaze/tool/glaze.tokens.json: Glaze's public token surface as plain
// variables and theme axes, read from the StyleX sources. Flutter's
// tool/generate_tokens.dart turns it into Dart, so its tokens cannot drift.
//
// Names are the StyleX import paths (`colors.background`, `brand.primary`,
// `shape.button`, `size.control`), so a value reads back into code one to one.
// Theme axes are the code's own theme names: `mode` (light | dark), `gray`
// (neutral | grays/<id>), `brand` (default | brands/<id>), `shape` (ShapeName)
// and `size` (SizeName). The first value of each axis is the default.
//
// Exported: the roles Glaze lets an app customize (colors, surfaces, layer,
// brand, the four status groups, shape, size, spacing, typography, font) and
// the shadow inks. Not exported: the raw brand and gray scales (components and
// apps read roles, never steps), motion, z-index and media constants.
//
// The target has no CSS, so values are lowered: colors to #RRGGBB[AA] (rgb(),
// color-mix with transparent, oklch), lengths to px at 100% scaling, line heights
// to ratios of their font size (a Flutter `height` is a ratio), letter
// spacing from em to px, font weights from variation settings to `wght`. A
// default-brand role that is unset in code (`initial`, each component naming
// its FF neutral fallback) points at that fallback variable instead.
//
//   bun scripts/generate-flutter-token-source.mjs          write the file
//   bun scripts/generate-flutter-token-source.mjs --check  fail when the file is stale
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const OUT = 'flutter/glaze/tool/glaze.tokens.json'
const read = (file) => readFileSync(file, 'utf8')

// ---------------------------------------------------------------- parsing

/** The `{ key: value }` body of `export const <name> = stylex.<fn>(...)`. */
function block(source, name, file) {
	const start = source.search(
		new RegExp(`(?:const|export const) ${name} = stylex\\.`),
	)
	if (start === -1) throw new Error(`${file}: missing ${name}`)
	const open = source.indexOf('{', start)
	const close = source.indexOf('\n})', open)
	const body = source.slice(open + 1, close)
	const entries = {}
	const re =
		/^\t(\w+):\s*\n?\s*(?:'([^']*)'|"([^"]*)"|`([^`]*)`|px\(([\d.]+)\)|([\w.]+))/gm
	for (const m of body.matchAll(re)) {
		entries[m[1]] =
			m[5] !== undefined
				? { px: Number(m[5]) }
				: m[6] !== undefined
					? { ref: m[6] }
					: (m[2] ?? m[3] ?? m[4])
	}
	return entries
}
const from = (file, name) => block(read(file), name, file)

// ---------------------------------------------------------------- colors

const clamp = (x) => Math.min(1, Math.max(0, x))
const hex2 = (x) =>
	Math.round(clamp(x) * 255)
		.toString(16)
		.padStart(2, '0')
		.toUpperCase()
const toHex = ([r, g, b, a = 1]) =>
	`#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a) : ''}`

function parseHex(s) {
	let h = s.slice(1)
	if (h.length <= 4) h = [...h].map((c) => c + c).join('')
	const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255
	return [n(0), n(2), n(4), h.length === 8 ? n(6) : 1]
}

const toLinear = (c) =>
	c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const fromLinear = (c) =>
	c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055

function oklabToRgb([L, a, b]) {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	].map(fromLinear)
}
function rgbToOklab([r, g, b]) {
	const [R, G, B] = [r, g, b].map(toLinear)
	const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
	const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
	const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	]
}

/** A CSS color as [r, g, b, a] in 0..1, or null for `initial`. */
function rgba(css) {
	const s = css.trim()
	if (s === 'initial' || s === 'transparent')
		return s === 'initial' ? null : [0, 0, 0, 0]
	if (s.startsWith('#')) return parseHex(s)
	let m = /^rgba?\(([^)]*)\)$/.exec(s)
	if (m) {
		const parts = m[1]
			.split(/[\s,/]+/)
			.filter(Boolean)
			.map(Number)
		return [parts[0] / 255, parts[1] / 255, parts[2] / 255, parts[3] ?? 1]
	}
	m = /^oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)$/.exec(s)
	if (m) {
		const [L, C, H] = [m[1] / 100, Number(m[2]), (Number(m[3]) * Math.PI) / 180]
		return [...oklabToRgb([L, C * Math.cos(H), C * Math.sin(H)]), 1]
	}
	// A color mixed with transparent keeps its own color at the mix's alpha.
	m = /^color-mix\(in oklab, (#[0-9a-fA-F]+) ([\d.]+)%, transparent\)$/.exec(s)
	if (m) {
		const [r, g, b] = parseHex(m[1])
		return [r, g, b, Number(m[2]) / 100]
	}
	throw new Error(`unsupported color: ${s}`)
}
const color = (css) => {
	const c = rgba(css)
	return c && toHex(c)
}
/** CSS color-mix(in oklab, a p%, b) of two opaque colors. */
function mixOklab(a, b, p) {
	const [A, B] = [rgba(a), rgba(b)].map(rgbToOklab)
	return toHex(oklabToRgb(A.map((x, i) => x * p + B[i] * (1 - p))))
}

/** A color at `k` times its own alpha (CSS color-mix with transparent). */
function fade(css, k) {
	const [r, g, b, a] = rgba(css)
	return toHex([r, g, b, a * k])
}
/** CSS color-mix(in srgb, a p%, b) of two opaque colors. */
function mixSrgb(a, b, p) {
	const [A, B] = [rgba(a), rgba(b)]
	return toHex(A.slice(0, 3).map((x, i) => x * p + B[i] * (1 - p)))
}

// ---------------------------------------------------------------- variables

const variables = {}
/** One variable: a plain value, or `[{ value, theme? }]` (no theme = default). */
const put = (name, type, value) => {
	variables[name] = { type, value }
}
/**
 * Themed entries, each tagged with every axis it varies on (a document with no
 * theme picked resolves each axis to its first value). Pen registers an axis's
 * values in the order entries first name them, so the default comes first; a
 * partial tag would let `{ mode: dark }` answer for `{ mode: dark, gray }`. The
 * plain value when every theme agrees.
 */
const themed = (entries) =>
	entries.every((e) => e.value === entries[0].value)
		? entries[0].value
		: entries

const MODES = ['light', 'dark']
const capital = (s) => s[0].toUpperCase() + s.slice(1)
const ids = (dir) =>
	readdirSync(dir)
		.filter((f) => f.endsWith('.stylex.ts'))
		.map((f) => f.replace('.stylex.ts', ''))
		.sort()
const GRAYS = ['neutral', ...ids('src/styles/grays')]
const BRANDS = ['default', ...ids('src/styles/brands')]

// Neutral colors and surfaces: mode × gray.
const COLOR_KEYS = [
	'background',
	'foreground',
	'card',
	'cardForeground',
	'muted',
	'mutedForeground',
	'accent',
	'accentForeground',
	'selected',
	'borderStrong',
	'border',
	'ring',
	'input',
	'overlayInk',
	'hover',
	'active',
	'tint',
	'tintHover',
	'scrim',
	'accentTint',
	'selectedFill',
]
const neutral = {}
for (const gray of GRAYS) {
	for (const mode of MODES) {
		const file =
			gray === 'neutral'
				? 'src/styles/themes.stylex.ts'
				: `src/styles/grays/${gray}.stylex.ts`
		neutral[`${gray}/${mode}`] = {
			colors: from(file, `${mode}Palette`),
			surfaces: from(file, `${mode}Surfaces`),
		}
	}
}
const byModeGray = (pick) =>
	themed(
		GRAYS.flatMap((gray) =>
			MODES.map((mode) => ({
				value: pick(neutral[`${gray}/${mode}`]),
				theme: { mode, gray },
			})),
		),
	)
for (const key of COLOR_KEYS)
	put(
		`colors.${key}`,
		'color',
		byModeGray((t) => color(t.colors[key])),
	)
for (let n = 1; n <= 8; n++)
	put(
		`surfaces.surface${n}`,
		'color',
		byModeGray((t) => color(t.surfaces[`surface${n}`])),
	)

// Raised surfaces on the page (surface 1): elevation.stylex.ts `onSurface1`.
const onSurface1 = from('src/styles/elevation.stylex.ts', 'onSurface1')
for (const key of ['raised', 'popover', 'dialog', 'indicator'])
	put(`layer.${key}`, 'color', `$${onSurface1[key].ref}`)

// Shadow inks. Pencil shadows have no spread, so the ladders in
// elevation.stylex.ts cannot be variables; components draw the hairline ring as
// a stroke in `ring` and the stacked drops in `drop`. Light: one 6% black ink;
// dark: a 14% black ring, 18% drops and a faint white inset highlight.
const shadowInk = {
	ring: ['rgb(0 0 0 / 0.06)', 'rgba(0,0,0,0.14)'],
	drop: ['rgb(0 0 0 / 0.06)', 'rgba(0,0,0,0.18)'],
	highlight: ['transparent', 'rgba(255,255,255,0.04)'],
}
for (const [key, [light, dark]] of Object.entries(shadowInk))
	put(
		`shadows.${key}`,
		'color',
		themed([
			{ value: color(light), theme: { mode: 'light' } },
			{ value: color(dark), theme: { mode: 'dark' } },
		]),
	)

// Brand roles: mode × brand. The default brand (themes.stylex.ts
// `brandDefault`) leaves most roles unset; each points at the neutral its
// components fall back to (button.stylex.ts and peers).
const BRAND_KEYS = [
	'accent',
	'accentForeground',
	'controlOn',
	'controlOnHover',
	'controlOnForeground',
	'focusRing',
	'primary',
	'primaryHover',
	'primaryForeground',
	'soft',
	'softActive',
	'text',
	'border',
]
const brandDefault = from('src/styles/themes.stylex.ts', 'brandDefaultPalette')
/** The roles a stock brand pairs its scale with (`brandRoles`, `signageRoles`). */
const rolesOf = (brand) => {
	const file = `src/styles/brands/${brand}.stylex.ts`
	const name = /export const light = \[scaleLight, (\w+),/.exec(read(file))?.[1]
	if (!name) throw new Error(`${file}: no light bundle`)
	return from('src/styles/brand-roles.stylex.ts', name)
}
const defaultFallback = {
	primary: () => '$colors.foreground',
	// FF's hover: 90% ink over the page, color-mix(in oklab, ...).
	primaryHover: (mode) => {
		const c = neutral[`neutral/${mode}`].colors
		return mixOklab(c.foreground, c.background, 0.9)
	},
	primaryForeground: () => '$colors.background',
	soft: () => '$colors.hover',
	softActive: () => '$colors.active',
	text: () => '$colors.foreground',
	border: () => '$colors.border',
}
const brandValue = (brand, mode, key) => {
	if (brand === 'default') {
		const v = brandDefault[key]
		if (v === 'initial') return defaultFallback[key](mode)
		// Derived from the accent (themes.stylex.ts): a reference, or its mix with black.
		if (v?.ref === 'brandPalette.accent') return color(brandDefault.accent)
		if (
			typeof v === 'string' &&
			/^color-mix\(in oklab, .*brandPalette\.accent|^color-mix\(in oklab, var\(/.test(
				v,
			)
		)
			return mixOklab(color(brandDefault.accent), '#000000', 0.92)
		return color(v)
	}
	const scale = from(
		`src/styles/brands/${brand}.stylex.ts`,
		`scale${capital(mode)}`,
	)
	const v = rolesOf(brand)[key]
	if (v?.ref?.startsWith('brandScale.'))
		return color(scale[v.ref.split('.')[1]])
	// A page role: the neutral it names, per gray.
	if (v?.ref?.startsWith('palette.')) return `$colors.${v.ref.split('.')[1]}`
	// Ink over the page, like the default primaryHover (on neutral).
	const mix =
		/^color-mix\(in oklab, \$\{palette\.(\w+)\} ([\d.]+)%, \$\{palette\.(\w+)\}\)$/.exec(
			v ?? '',
		)
	if (mix) {
		const c = neutral[`neutral/${mode}`].colors
		return mixOklab(c[mix[1]], c[mix[3]], Number(mix[2]) / 100)
	}
	if (typeof v === 'string') return color(v)
	throw new Error(`brands/${brand}: unsupported role ${key}`)
}
for (const key of BRAND_KEYS)
	put(
		`brand.${key}`,
		'color',
		themed(
			BRANDS.flatMap((brand) =>
				MODES.map((mode) => ({
					value: brandValue(brand, mode, key),
					theme: { mode, brand },
				})),
			),
		),
	)

// Status roles: mode.
for (const status of ['danger', 'success', 'warning', 'info']) {
	const light = from('src/styles/status-themes.stylex.ts', `${status}Light`)
	const dark = from('src/styles/status-themes.stylex.ts', `${status}Dark`)
	for (const key of Object.keys(light))
		put(
			`${status}.${key}`,
			'color',
			themed([
				{ value: color(light[key]), theme: { mode: 'light' } },
				{ value: color(dark[key]), theme: { mode: 'dark' } },
			]),
		)
}

// Lengths. `calc(infinity * 1px)` (a capsule) lowers to 999.
const length = (v) => {
	if (typeof v === 'object' && 'px' in v) return v.px
	if (v === '0px') return 0
	if (v === 'calc(infinity * 1px)') return 999
	return undefined
}

// Shape: the shape themes of theme-names.ts, `rounded` first (the default).
const SHAPES = {
	rounded: 'rounded',
	none: 'shapeNone',
	small: 'shapeSmall',
	large: 'shapeLarge',
	pill: 'pill',
	sharp: 'sharp',
}
const shapes = Object.fromEntries(
	Object.entries(SHAPES).map(([name, theme]) => [
		name,
		from('src/styles/shapes.stylex.ts', theme),
	]),
)
for (const key of Object.keys(shapes.rounded))
	put(
		`shape.${key}`,
		'number',
		themed(
			Object.keys(SHAPES).map((name) => ({
				value: length(shapes[name][key]),
				theme: { shape: name },
			})),
		),
	)

// Size: default and compact. Lengths only (a `min(vw, ...)` width has no
// Pencil form); a `<role>Line` becomes the ratio of its role's font size.
const sizes = {
	default: from('src/styles/sizes.stylex.ts', 'defaultSize'),
	compact: from('src/styles/sizes.stylex.ts', 'compact'),
}
const round = (x, digits = 4) => Number(x.toFixed(digits))
const sizeValue = (s, key) => {
	const line = /^(\w+)Line$/.exec(key)
	if (line && s[line[1]]) return round(length(s[key]) / length(s[line[1]]))
	return length(s[key])
}
for (const key of Object.keys(sizes.default)) {
	if (sizeValue(sizes.default, key) === undefined) continue
	put(
		`size.${key}`,
		'number',
		themed([
			{ value: sizeValue(sizes.default, key), theme: { size: 'default' } },
			{ value: sizeValue(sizes.compact, key), theme: { size: 'compact' } },
		]),
	)
}

// Pencil-only geometry (`pen.*`). Pen binds variables to padding, gap, radius
// and type but not to width or height, so a control's height is its padding
// around the text line, and a square's side is twice its padding. Each value
// is derived from the `size` roles above, per density.
const DERIVED = {
	// Rows on the control ladder: (height - text line) / 2 around `size.text`
	// on `size.bodyLine`, or `size.caption` on `size.captionLine` for badges.
	controlPy: (s) => (length(s.control) - length(s.bodyLine)) / 2,
	segmentItemPy: (s) => (length(s.segmentItem) - length(s.bodyLine)) / 2,
	navRowPy: (s) => (length(s.navRow) - length(s.bodyLine)) / 2,
	navSubPy: (s) => (length(s.navSub) - length(s.bodyLine)) / 2,
	// The 48px `size="lg"` sidebar row (sidebarMenuStyles.buttonLg, fixed at
	// both densities): one line, or the label over its caption `description`.
	navLgPy: (s) => (48 - length(s.bodyLine)) / 2,
	navLgDescribedPy: (s) =>
		(48 - length(s.bodyLine) - length(s.captionLine)) / 2,
	badgePy: (s) => (length(s.badgeHeight) - length(s.captionLine)) / 2,
	// A glyph-only control: the icon centred in a control-height square.
	iconButtonPad: (s) => (length(s.control) - length(s.icon)) / 2,
	// Squares drawn as an empty frame with this padding on every side.
	checkHalf: (s) => length(s.checkSquare) / 2,
	radioDotHalf: (s) => length(s.radioDot) / 2,
	switchThumbHalf: (s) => length(s.switchThumb) / 2,
	// Switch track: the thumb's inset, and the inset plus its travel on the
	// side it leaves (track width = thumb + 2 * inset + travel).
	switchInset: (s) => (length(s.switchTrackHeight) - length(s.switchThumb)) / 2,
	switchInsetTravel: (s) =>
		length(s.switchTrackWidth) -
		length(s.switchThumb) -
		(length(s.switchTrackHeight) - length(s.switchThumb)) / 2,
}
for (const [key, derive] of Object.entries(DERIVED))
	put(
		`pen.${key}`,
		'number',
		themed([
			{ value: derive(sizes.default), theme: { size: 'default' } },
			{ value: derive(sizes.compact), theme: { size: 'compact' } },
		]),
	)

// Pencil-only colors (`pen.*`). Pencil fills take no opacity, so the mixes
// components compute in CSS are resolved here per theme, from the same roles.
const PEN_NEUTRAL = {
	// Input hover: colors.muted at 50% (field.stylex.ts).
	inputHover: (c) => fade(c.muted, 0.5),
	// Card tiles and menu separators: colors.border at 60% (card, dropdown).
	borderSoft: (c) => fade(c.border, 0.6),
	// Table row rule: colors.accent at 40% (table.stylex.ts).
	tableRule: (c) => fade(c.accent, 0.4),
	// Progress track: colors.foreground at 15% (progress.stylex.ts).
	progressTrack: (c) => fade(c.foreground, 0.15),
	// Banner description and ghost action: colors.foreground at 70%.
	foreground70: (c) => fade(c.foreground, 0.7),
}
for (const [key, derive] of Object.entries(PEN_NEUTRAL))
	put(
		`pen.${key}`,
		'color',
		byModeGray((t) => derive(t.colors)),
	)
// Badge and toned avatar fills: a status primary at 15% over the page
// (badge.stylex.ts, color-mix in srgb).
for (const status of ['danger', 'success', 'warning', 'info'])
	put(
		`pen.${status}Tone`,
		'color',
		byModeGray((t) => {
			const mode = t.colors.scheme
			const primary = from(
				'src/styles/status-themes.stylex.ts',
				`${status}${capital(mode)}`,
			).primary
			return mixSrgb(primary, t.colors.background, 0.15)
		}),
	)
// A checked checkbox or radio: the brand's solid box with its contrast mark;
// with no brand, FF's bare ink mark (checkbox.stylex.ts: brand.primary ??
// transparent, brand.primaryForeground ?? colors.foreground).
for (const [key, branded, unbranded] of [
	['checkedFill', 'primary', '#00000000'],
	['checkedInk', 'primaryForeground', '$colors.foreground'],
])
	put(
		`pen.${key}`,
		'color',
		themed(
			BRANDS.flatMap((brand) =>
				MODES.map((mode) => ({
					value:
						brand === 'default' ? unbranded : brandValue(brand, mode, branded),
					theme: { mode, brand },
				})),
			),
		),
	)

// Spacing and the nine-step type scale (tokens.stylex.ts), unthemed.
const tokens = read('src/styles/tokens.stylex.ts')
const spacing = block(tokens, 'spacing', 'tokens.stylex.ts')
for (const [key, v] of Object.entries(spacing))
	put(`spacing.${key}`, 'number', length(v))
const type = block(tokens, 'typography', 'tokens.stylex.ts')
for (let n = 1; n <= 9; n++) {
	const fontSize = length(type[`fontSize${n}`])
	put(`typography.fontSize${n}`, 'number', fontSize)
	put(
		`typography.lineHeight${n}`,
		'number',
		round(length(type[`lineHeight${n}`]) / fontSize),
	)
	put(
		`typography.letterSpacing${n}`,
		'number',
		round(parseFloat(type[`letterSpacing${n}`]) * fontSize, 3),
	)
}

// Font: Pencil takes one family name; the weights are the `wght` axis of the
// variation settings, rounded to Pen's hundreds (it draws 550 as 500):
// semibold 600 is one notch heavier than the code's 550. `mono` is the system monospace in code (ui-monospace),
// which Pen cannot load; Geist Mono, from Pen's Google catalogue, stands in.
const font = block(tokens, 'font', 'tokens.stylex.ts')
put(
	'font.sans',
	'string',
	/'([^']+)'/.exec(font.sans)[1].replace(/ Variable$/, ''),
)
put('font.mono', 'string', 'Geist Mono')
for (const key of ['normal', 'semibold', 'bold'])
	put(
		`font.${key}`,
		'string',
		String(
			Math.round(Number(/'wght' (\d+)/.exec(font[key])[1]) / 100 + 1e-9) * 100,
		),
	)

// The document font: Inter (wght axis, latin) from Google Fonts,
// the only host Pen fetches fonts from (its own catalogue is on
// fonts.gstatic.com), so no font file ships in the repo or the package. The URL
// is the `latin` face of
// https://fonts.googleapis.com/css2?family=Inter:wght@100..900
// requested with a current browser user agent; refresh it when Google bumps the
// family's version.
const fonts = [
	{
		name: variables['font.sans'].value,
		url: 'https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
		weight: [100, 900],
		axes: [{ tag: 'wght', start: 100, end: 900 }],
	},
]

// ---------------------------------------------------------------- output

const themes = {
	mode: MODES,
	gray: GRAYS,
	brand: BRANDS,
	shape: Object.keys(SHAPES),
	size: Object.keys(sizes),
}
const json = `${JSON.stringify({ themes, fonts, variables }, null, '\t')}\n`

if (process.argv.includes('--check')) {
	if (!existsSync(OUT) || read(OUT) !== json) {
		console.error(
			`${OUT} is stale: run bun scripts/generate-flutter-token-source.mjs`,
		)
		process.exit(1)
	}
} else {
	writeFileSync(OUT, json)
	console.log(`${OUT}: ${Object.keys(variables).length} variables`)
}
