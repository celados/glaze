#!/usr/bin/env bun
// Writes the generated scale themes from @radix-ui/colors (MIT), one module per
// theme so an app's stylesheet carries only the themes it imports (StyleX emits
// every createTheme of each module it reaches, used or not):
//
// - src/styles/brands/<id>.stylex.ts: a Radix accent's light, dark and system
//   `brandScale` themes, and the `light` / `dark` / `system` bundles that pair
//   each with `brandRoles`;
// - src/styles/grays/<id>.stylex.ts: FF's neutral `colors` and `surfaces`
//   ladders (read from themes.stylex.ts) tinted with a Radix gray (slate, mauve,
//   sage, olive, sand): each neutral keeps FF's oklab lightness and takes the
//   chroma and hue of the Radix gray step nearest in lightness, so the ladder's
//   structure stays FF's and only its temperature changes; light, dark and
//   system variants and the mode bundles that replace `themes.light|dark|system`;
// - src/styles/system-themes.stylex.ts and system-shadows.stylex.ts: FF's own
//   colors, surfaces and shadows as `system` themes. Every system value is
//   written once as light-dark(<light>, <dark>), so it follows the element's
//   `color-scheme` instead of a class;
// - src/styles/status.stylex.ts and status-themes.stylex.ts: the four status
//   colors (danger, success, warning, info) as role groups; the stock mode
//   bundles carry them, roles only (see "Status colors" below);
// - src/styles/status-scales.stylex.ts, status-roles.stylex.ts and
//   status-scale-themes.stylex.ts: the same four as opt-in Radix 12-step
//   scales with the roles mapped onto them, for apps that read raw steps or
//   supply their own scale;
// - src/styles/theme-catalog.ts: every brand and gray by id
//   (`@celados/glaze/tokens/catalog`), for pickers that offer them all;
// - .storybook/brand-swatches.ts: step 9 of each brand, for the customizer.
//
// Steps and alpha steps come from @radix-ui/colors (MIT, sRGB hex). `contrast`
// (the text color on step 9) comes from Radix Themes'
// packages/radix-ui-themes/src/styles/tokens/colors/<name>.css (MIT): white,
// except the light accents whose step 9 needs dark text.
//
//   bun scripts/generate-scales.mjs          write the modules
//   bun scripts/generate-scales.mjs --check  fail when it is stale
import * as radix from '@radix-ui/colors'
import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'

import { groundPairs } from '../src/palette/ground.js'

const root = path.resolve(import.meta.dirname, '..')
const styles = path.join(root, 'src/styles')
const brandDir = path.join(styles, 'brands')
const grayDir = path.join(styles, 'grays')
const catalogTarget = path.join(styles, 'theme-catalog.ts')
const swatchTarget = path.join(root, '.storybook/brand-swatches.ts')
const systemTarget = path.join(styles, 'system-themes.stylex.ts')
const systemShadowTarget = path.join(styles, 'system-shadows.stylex.ts')
const grayRolesTarget = path.join(styles, 'gray-roles.stylex.ts')
const statusVarsTarget = path.join(styles, 'status.stylex.ts')
const statusRolesTarget = path.join(styles, 'status-roles.stylex.ts')
const statusThemesTarget = path.join(styles, 'status-themes.stylex.ts')
const statusScalesTarget = path.join(styles, 'status-scales.stylex.ts')
const statusScaleThemesTarget = path.join(
	styles,
	'status-scale-themes.stylex.ts',
)

/**
 * Glaze brand ids in Radix's accent order, each with its Radix scale. The ids
 * Glaze shipped before the scales keep their names: `blood-orange` is Radix
 * tomato and `rose` is Radix ruby, the nearest hues.
 */
export const accents = [
	['gold', 'gold'],
	['bronze', 'bronze'],
	['brown', 'brown'],
	['yellow', 'yellow'],
	['amber', 'amber'],
	['orange', 'orange'],
	['blood-orange', 'tomato'],
	['red', 'red'],
	['rose', 'ruby'],
	['crimson', 'crimson'],
	['pink', 'pink'],
	['plum', 'plum'],
	['purple', 'purple'],
	['violet', 'violet'],
	['iris', 'iris'],
	['indigo', 'indigo'],
	['blue', 'blue'],
	['cyan', 'cyan'],
	['teal', 'teal'],
	['jade', 'jade'],
	['green', 'green'],
	['grass', 'grass'],
	['lime', 'lime'],
	['mint', 'mint'],
	['sky', 'sky'],
]

/**
 * Composed brands: a stock accent's scale under its own roles
 * (brand-roles.stylex.ts) instead of `brandRoles`. `signage` is Radix yellow
 * on labelled fills only, with ink controls and neutral highlights.
 */
export const composed = [['signage', 'yellow', 'signageRoles']]

// Radix Themes `--<name>-contrast`: white unless listed (light-mode 12 of the
// paired gray).
const darkContrast = {
	amber: '#21201c',
	yellow: '#21201c',
	lime: '#1d211c',
	mint: '#1a211e',
	sky: '#1c2024',
}

const steps = Array.from({ length: 12 }, (_, i) => i + 1)

function scaleEntries(name, mode) {
	const solid = radix[mode === 'light' ? name : `${name}Dark`]
	const alpha = radix[mode === 'light' ? `${name}A` : `${name}DarkA`]
	return [
		...steps.map((n) => [`step${n}`, solid[`${name}${n}`]]),
		...steps.map((n) => [`alpha${n}`, alpha[`${name}A${n}`]]),
		['contrast', darkContrast[name] ?? '#ffffff'],
	]
}

/**
 * A brand's scale with its ground pairs (src/palette/ground.js): generated
 * under the contrast proof, which throws when a pair misses its bound.
 */
function brandEntries(id, name, mode) {
	const scale = scaleEntries(name, mode)
	const { pairs } = groundPairs(Object.fromEntries(scale), `${id} (${mode})`)
	return [...scale, ...Object.entries(pairs)]
}

/** One `createTheme(group, { key: 'value' })` export. */
function themeExport(name, group, entries) {
	const lines = entries.map(([key, value]) => `\t${key}: '${value}',`)
	return `export const ${name} = stylex.createTheme(${group}, {\n${lines.join('\n')}\n})`
}

const camel = (id) => id.replace(/-(\w)/g, (_, c) => c.toUpperCase())
const key = (id) => (/^[a-z]+$/.test(id) ? id : `'${id}'`)

function renderBrand(id, name, roles = 'brandRoles') {
	return `// Generated by scripts/generate-scales.mjs from @radix-ui/colors (MIT)
// and Radix Themes' contrast colors (MIT). Do not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import { ${roles} } from '../brand-roles.stylex'
import { pageRoles } from '../page-roles.stylex'
import { brandScale } from '../tokens.stylex'

// The \`${id}\` brand: Radix ${name} as the \`brandScale\` with its ground pairs
// (src/palette/ground.js, under a contrast proof), light, dark and system
// (light-dark() of both), each paired with \`${roles}\` (the page's brand
// roles) and \`pageRoles\` in a bundle.

${themeExport('scaleLight', 'brandScale', brandEntries(id, name, 'light'))}

${themeExport('scaleDark', 'brandScale', brandEntries(id, name, 'dark'))}

${themeExport(
	'scaleSystem',
	'brandScale',
	systemEntries(
		brandEntries(id, name, 'light'),
		brandEntries(id, name, 'dark'),
	),
)}

export const light = [scaleLight, ${roles}, ...pageRoles] as const
export const dark = [scaleDark, ${roles}, ...pageRoles] as const
export const system = [scaleSystem, ${roles}, ...pageRoles] as const
`
}

/** The stock brands, Radix accents then composed ones: [id, radix name, roles]. */
const stockBrands = [
	...accents.map(([id, name]) => [id, name, 'brandRoles']),
	...composed,
]

// --- Gray themes ---------------------------------------------------------

export const grays = ['mauve', 'slate', 'sage', 'olive', 'sand']

// The neutral roles a gray tints; status colors, overlays and scrims stay FF's.
const tinted = new Set([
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
	'checkerA',
	'checkerB',
	'accentTint',
	'selectedFill',
])

const toLinear = (c) =>
	c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const fromLinear = (c) =>
	c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055

function hexToOklab(hex) {
	const [r, g, b] = [1, 3, 5].map((i) =>
		toLinear(parseInt(hex.slice(i, i + 2), 16) / 255),
	)
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	]
}

function oklabToHex([L, a, b]) {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
	const rgb = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]
	return `#${rgb
		.map((c) =>
			Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255)
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')
		.toUpperCase()}`
}

/** FF's lightness, the nearest Radix gray step's chroma and hue. */
function tint(L, gray, mode) {
	const scale = Object.values(radix[mode === 'light' ? gray : `${gray}Dark`])
	const [, a, b] = scale
		.map(hexToOklab)
		.reduce((best, lab) =>
			Math.abs(lab[0] - L) < Math.abs(best[0] - L) ? lab : best,
		)
	return [L, a, b]
}

function tintValue(value, gray, mode) {
	return value
		.replace(/#[0-9a-fA-F]{6}\b/g, (hex) =>
			/^#f{6}$/i.test(hex)
				? hex
				: oklabToHex(tint(hexToOklab(hex)[0], gray, mode)),
		)
		.replace(/oklch\(([\d.]+)% 0 0\)/g, (_, percent) => {
			const [L, a, b] = tint(Number(percent) / 100, gray, mode)
			const chroma = Math.hypot(a, b)
			const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
			return `oklch(${percent}% ${chroma.toFixed(4)} ${hue.toFixed(1)})`
		})
}

const themesSource = ['themes.stylex.ts', 'elevation.stylex.ts']
	.map((file) => readFileSync(path.join(styles, file), 'utf8'))
	.join('\n')

/**
 * The `key: 'value'` pairs of one FF theme (themes.stylex.ts and
 * elevation.stylex.ts; a long value may sit on the line after its key).
 */
function ffTheme(name) {
	const start = themesSource.indexOf(
		`export const ${name} = stylex.createTheme`,
	)
	if (start < 0) throw new Error(`missing ${name}`)
	const body = themesSource.slice(start, themesSource.indexOf('\n})', start))
	return [...body.matchAll(/^\t(\w+):\s*'([^']*)',$/gm)].map((m) => [
		m[1],
		m[2],
	])
}

const themeSuffix = (group) => (group === 'palette' ? 'Palette' : 'Surfaces')

function grayEntries(gray, mode, group) {
	const ff = ffTheme(`${mode}${themeSuffix(group)}`)
	return ff.map(([key, value]) => [
		key,
		group === 'surfaces' || tinted.has(key)
			? tintValue(value, gray, mode)
			: value,
	])
}

function renderGray(gray) {
	const group = (mode, group) =>
		themeExport(
			`${mode}${themeSuffix(group)}`,
			group,
			mode === 'system'
				? systemEntries(
						grayEntries(gray, 'light', group),
						grayEntries(gray, 'dark', group),
					)
				: grayEntries(gray, mode, group),
		)
	return `// Generated by scripts/generate-scales.mjs: FF's neutral ladders
// (themes.stylex.ts) tinted with Radix ${gray} from @radix-ui/colors (MIT). Do
// not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import {
	darkShadows,
	lightShadows,
	onSurface1,
	systemShadows,
} from '../elevation.stylex'
import { pageRoles } from '../page-roles.stylex'
import { statusDark, statusLight, statusSystem } from '../status-themes.stylex'
import { palette, surfaces } from '../tokens.stylex'

// The \`${gray}\` gray: mode bundles that replace \`themes.light\` / \`dark\` /
// \`system\` (a region applies one mode bundle, never two). The palette
// themes write the page's neutral values; \`pageRoles\` maps \`colors\` onto them.

${['light', 'dark', 'system'].flatMap((mode) => [group(mode, 'palette'), group(mode, 'surfaces')]).join('\n\n')}

export const light = [lightPalette, ...pageRoles, lightSurfaces, lightShadows, onSurface1, ...statusLight]
export const dark = [darkPalette, ...pageRoles, darkSurfaces, darkShadows, onSurface1, ...statusDark]
export const system = [systemPalette, ...pageRoles, systemSurfaces, systemShadows, onSurface1, ...statusSystem]
`
}

// --- App gray roles ------------------------------------------------------

// The neutral roles on an application's `grayScale`, one step per role in both
// modes as Radix Themes uses its scales (2 subtle backgrounds, 5 component
// fills, 6 borders, 8 strong borders, 11–12 text). Keys are the `tinted` roles;
// every other `colors` key keeps the stock mode's value.
const g = (key) => `\${grayScale.${key}}`
export const grayRoleSteps = {
	background: 'background',
	foreground: 'step12',
	card: 'panel',
	cardForeground: 'step12',
	muted: 'step2',
	mutedForeground: 'step11',
	accent: 'step5',
	accentForeground: 'step12',
	selected: 'step6',
	borderStrong: 'step8',
	border: 'alpha6',
	ring: 'step5',
	input: 'step5',
	checkerA: 'step5',
	checkerB: 'step1',
	accentTint: 'alpha2',
	selectedFill: 'alpha5',
}
// Surfaces: the page, a half step, the panel, then the panel lifted toward
// white by FF's ~3% dark steps (a white light panel stays white, FF's look).
const graySurfaces = {
	surface1: g('background'),
	surface2: `color-mix(in oklab, ${g('background')}, ${g('panel')})`,
	surface3: g('panel'),
	...Object.fromEntries(
		[4, 5, 6, 7, 8].map((n) => [
			`surface${n}`,
			`color-mix(in srgb, ${g('panel')}, #ffffff ${(n - 3) * 3}%)`,
		]),
	),
}

/** A stock literal for a key the app does not own, else the scale reference. */
function grayRoleEntries(mode, group) {
	const suffix = themeSuffix(group)
	const light = Object.fromEntries(ffTheme(`light${suffix}`))
	const dark = Object.fromEntries(ffTheme(`dark${suffix}`))
	return Object.keys(light).map((key) => {
		const mapped =
			group === 'palette'
				? grayRoleSteps[key] && g(grayRoleSteps[key])
				: graySurfaces[key]
		if (mapped) {
			const bare = /^\$\{([^}]+)\}$/.exec(mapped)
			return [key, bare ? bare[1] : `\`${mapped}\``]
		}
		const literal =
			mode === 'system'
				? key === 'scheme' || key === 'overlay'
					? 'initial'
					: lightDark(light[key], dark[key])
				: { light, dark }[mode][key]
		return [key, `'${literal}'`]
	})
}

function grayRoleTheme(name, group, entries) {
	const lines = entries.map(([key, value]) => `\t${key}: ${value},`)
	return `const ${name} = stylex.createTheme(${group}, {\n${lines.join('\n')}\n})`
}

function renderGrayRoles() {
	// The surfaces mapping is the same in every mode: one theme.
	const themes = [
		...['light', 'dark', 'system'].map((mode) =>
			grayRoleTheme(
				`${mode}Palette`,
				'palette',
				grayRoleEntries(mode, 'palette'),
			),
		),
		grayRoleTheme(
			'graySurfaces',
			'surfaces',
			grayRoleEntries('light', 'surfaces'),
		),
	]
	return `// Generated by scripts/generate-scales.mjs: Glaze's neutral roles mapped onto
// an application's \`grayScale\`, with the stock modes' status scales, overlays
// and shadows (status-themes.stylex.ts, elevation.stylex.ts). Do not edit;
// rerun the script.
import * as stylex from '@stylexjs/stylex'

import {
	darkShadows,
	lightShadows,
	onSurface1,
	systemShadows,
} from './elevation.stylex'
import { pageRoles } from './page-roles.stylex'
import { statusDark, statusLight, statusSystem } from './status-themes.stylex'
import { grayScale, palette, surfaces } from './tokens.stylex'

${themes.join('\n\n')}

/**
 * Mode bundles for an application's own neutrals, in place of
 * \`themes.light|dark|system\`: Glaze's neutral palette (which \`colors\` reads
 * through \`pageRoles\`) and the \`surfaces\` ladder read the app's
 * \`grayScale\`; status scales, scrims, interaction tints and shadows are the
 * stock mode's. Apply the app's \`grayScale\` theme on the same element (or
 * above it): \`stylex.props(...grayRoles.system, appGray, appScale, brandRoles)\`.
 */
export const grayRoles = {
	light: [lightPalette, ...pageRoles, graySurfaces, lightShadows, onSurface1, ...statusLight],
	dark: [darkPalette, ...pageRoles, graySurfaces, darkShadows, onSurface1, ...statusDark],
	system: [systemPalette, ...pageRoles, graySurfaces, systemShadows, onSurface1, ...statusSystem],
}
`
}

function renderCatalog() {
	const imports = [
		...stockBrands.map(
			([id]) => `import * as ${camel(id)} from './brands/${id}.stylex'`,
		),
		...grays.map((gray) => `import * as ${gray} from './grays/${gray}.stylex'`),
	].join('\n')
	const bundle = (name) =>
		`{ light: ${name}.light, dark: ${name}.dark, system: ${name}.system }`
	return `// Generated by scripts/generate-scales.mjs. Do not edit; rerun the script.
//
// The stock brand and gray catalogue by id, for pickers that offer every theme
// (the Storybook customizer, the studio example). Importing it emits the CSS of
// every stock brand and gray; an app that applies known themes imports their
// modules (\`@celados/glaze/tokens/brands/<id>.stylex\`) instead.
import { brandDefault, themes } from './themes.stylex'
${imports}

/**
 * Brand bundles by id; apply the variant matching the active mode (\`system\`
 * with \`themes.system\`). \`default\` is FF's; then the Radix accent scales
 * in Radix's order, then the composed brands (an accent under its own roles).
 */
export const brands = {
\tdefault: {
\t\tlight: brandDefault,
\t\tdark: brandDefault,
\t\tsystem: brandDefault,
\t},
${stockBrands.map(([id]) => `\t${key(id)}: ${bundle(camel(id))},`).join('\n')}
}
export type BrandId = keyof typeof brands

/**
 * Mode bundles by Radix gray name, each in place of \`themes.light|dark|system\`.
 * \`neutral\` is FF's Tailwind neutral, the default (\`themes\`).
 */
export const grays = {
\tneutral: themes,
${grays.map((gray) => `\t${gray}: ${bundle(gray)},`).join('\n')}
}
export type GrayId = keyof typeof grays
`
}

function renderSwatches() {
	const key = (id) => (/^[a-z]+$/.test(id) ? id : `'${id}'`)
	return `// Generated by scripts/generate-scales.mjs: step 9 of each stock brand
// (light), for the customizer's swatches. \`default\` is FF's #6B97FF.
export const brandSwatches = {
\tdefault: '#6B97FF',
${stockBrands.map(([id, name]) => `\t${key(id)}: '${radix[name][`${name}9`]}',`).join('\n')}
} as const

/** The gray swatches (step 9, light); \`neutral\` is FF's own Tailwind neutral. */
export const graySwatches = {
\tneutral: '#737373',
${grays.map((g) => `\t${g}: '${radix[g][`${g}9`]}',`).join('\n')}
} as const
`
}

// --- System themes -------------------------------------------------------

/** One value that resolves to `light` or `dark` by the used color-scheme. */
const lightDark = (light, dark) =>
	light === dark ? light : `light-dark(${light}, ${dark})`

/** Splits a box-shadow list at its top-level commas. */
const shadowLayers = (value) => value.split(/,(?![^(]*\))/).map((s) => s.trim())
const shadowColor = /rgba?\([^)]*\)/

/**
 * The light and dark shadow recipes differ in structure (the dark ladder adds
 * inset highlights and rings), so the system shadow carries both layer lists,
 * each colored transparent in the other mode: a transparent layer paints
 * nothing, so either mode renders exactly its own recipe.
 */
function systemShadow(light, dark) {
	if (light === dark) return light
	const only = (layer, mode) =>
		layer.replace(shadowColor, (color) =>
			mode === 'light'
				? lightDark(color, 'transparent')
				: lightDark('transparent', color),
		)
	return [
		...shadowLayers(light).map((layer) => only(layer, 'light')),
		...shadowLayers(dark).map((layer) => only(layer, 'dark')),
	].join(', ')
}

/**
 * Light and dark entries merged key by key. `scheme` is unset (`initial`), so a
 * component's `color-scheme: <scheme>` is invalid and inherits the scheme the
 * application sets on the root. The `overlay` rgb triplet has no light-dark()
 * form and is unset too; `overlayInk` is its color.
 */
function systemEntries(light, dark, merge = lightDark) {
	const darkValues = Object.fromEntries(dark)
	return light.map(([key, value]) => [
		key,
		key === 'scheme' || key === 'overlay'
			? 'initial'
			: merge(value, darkValues[key]),
	])
}

function renderSystem() {
	const ff = (group) =>
		systemEntries(ffTheme(`light${group}`), ffTheme(`dark${group}`))
	return `// Generated by scripts/generate-scales.mjs: FF's palette and surfaces as
// \`system\` themes, each value light-dark(<light>, <dark>) of the stock light and
// dark themes (themes.stylex.ts), so they follow the element's \`color-scheme\`.
// Do not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import { palette, surfaces } from './tokens.stylex'

${themeExport('systemPalette', 'palette', ff('Palette'))}

${themeExport('systemSurfaces', 'surfaces', ff('Surfaces'))}
`
}

function renderSystemShadows() {
	return `// Generated by scripts/generate-scales.mjs: FF's shadow ladders as a
// \`system\` theme (elevation.stylex.ts): both recipes, each colored transparent
// in the other mode. Do not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import { shadows } from './tokens.stylex'

${themeExport(
	'systemShadows',
	'shadows',
	systemEntries(ffTheme('lightShadows'), ffTheme('darkShadows'), systemShadow),
)}
`
}

// --- Status colors -------------------------------------------------------

/**
 * The status colors: each is a Radix scale plus the brand roles on it. The hue
 * is the Radix scale nearest FF's Tailwind value in OKLCH (hue, lightness,
 * chroma): red for #EF4444, grass for #22C55E (hue 147 against green's 158),
 * amber for #F59E0B, blue for #3B82F6. FF defines each status' solid fill, so
 * the stock themes keep it as step 9 (light, dark) with FF's text on it; every
 * other step is the Radix scale's, and step 10 is FF's solid moved by the
 * lightness step Radix takes from 9 to 10.
 */
export const statuses = [
	[
		'danger',
		'red',
		{ light: ['#EF4444', '#FFFFFF'], dark: ['#FCA5A5', '#171717'] },
	],
	[
		'success',
		'grass',
		{ light: ['#22C55E', '#FFFFFF'], dark: ['#86EFAC', '#171717'] },
	],
	[
		'warning',
		'amber',
		{ light: ['#F59E0B', '#FFFFFF'], dark: ['#FCD34D', '#171717'] },
	],
	[
		'info',
		'blue',
		{ light: ['#3B82F6', '#FFFFFF'], dark: ['#93C5FD', '#171717'] },
	],
]

// The brand role vocabulary, one Radix step each (brand-roles.stylex.ts), plus
// what `highContrast` and the focus ring read: Radix's step-12 solid with
// step-1 text, and step 8.
const statusRoleSteps = {
	primary: 'step9',
	primaryHover: 'step10',
	primaryForeground: 'contrast',
	soft: 'alpha3',
	softActive: 'alpha4',
	text: 'step11',
	border: 'alpha8',
	high: 'step12',
	onHigh: 'step1',
	ring: 'step8',
}

function statusEntries(radixName, mode, [solid, contrast]) {
	const base = Object.fromEntries(scaleEntries(radixName, mode))
	const dL = hexToOklab(base.step10)[0] - hexToOklab(base.step9)[0]
	const [L, a, b] = hexToOklab(solid)
	return Object.entries({
		...base,
		step9: solid,
		step10: oklabToHex([L + dL, a, b]),
		alpha9: solid,
		contrast,
	})
}

/** The role values of one status in one mode (the stock scale's steps). */
function statusRoleEntries(radixName, mode, ff) {
	const scale = Object.fromEntries(statusEntries(radixName, mode, ff))
	return Object.entries(statusRoleSteps).map(([role, step]) => [
		role,
		scale[step],
	])
}

const capitalize = (m) => m[0].toUpperCase() + m.slice(1)

function renderStatusVars() {
	const lines = (pairs) => pairs.map(([k, v]) => `\t${k}: '${v}',`).join('\n')
	const blocks = statuses.map(
		([id, radixName, ff]) =>
			`/** \`${id}\`'s roles (Radix ${radixName}): the brand vocabulary plus \`high\` / \`onHigh\` (\`highContrast\`) and \`ring\`. Defaults are the stock light values. */
export const ${id} = stylex.defineVars({
${lines(statusRoleEntries(radixName, 'light', ff.light))}
})`,
	)
	return `// Generated by scripts/generate-scales.mjs from @radix-ui/colors (MIT). Do not
// edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

// The status colors as role groups (README "Status colors"): \`danger\`,
// \`success\`, \`warning\`, \`info\`, each the \`brand\` vocabulary (primary,
// primaryHover, primaryForeground, soft, softActive, text, border) plus the
// step-12 / step-1 pair \`highContrast\` reads (\`high\`, \`onHigh\`) and \`ring\`
// (step 8). Defaults are the stock light values, so with no theme applied the
// solid fills are FF's own (#EF4444, #22C55E, #F59E0B, #3B82F6); the mode
// bundles (status-themes.stylex.ts) set the roles per mode. The raw 12-step
// scales are opt-in (status-scales.stylex.ts), so the default theme carries
// only these roles.

${blocks.join('\n\n')}
`
}

function renderStatusScaleVars() {
	const lines = (pairs) => pairs.map(([k, v]) => `\t${k}: '${v}',`).join('\n')
	const blocks = statuses.map(
		([id, radixName, ff]) =>
			`/** \`${id}\`'s 12-step scale (Radix ${radixName}): the stock light values. */
export const ${id}Scale = stylex.defineVars({
${lines(statusEntries(radixName, 'light', ff.light))}
})`,
	)
	return `// Generated by scripts/generate-scales.mjs from @radix-ui/colors (MIT). Do not
// edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

// The status scales (steps 1-12, alpha 1-12 and \`contrast\`, Radix's model),
// opt-in: no component reads them, so an app that does not import this module
// (or status-scale-themes.stylex.ts / status-roles.stylex.ts) pays nothing.
// Import it to read raw steps or to recolor a status with its own scale (then
// map the roles onto it with \`<name>Roles\`).

${blocks.join('\n\n')}
`
}

function renderStatusRoles() {
	const themes = statuses.map(
		([
			id,
		]) => `/** \`${id}\` roles on \`${id}Scale\`; apply beside a \`${id}Scale\` theme. */
export const ${id}Roles = stylex.createTheme(${id}, {
${Object.entries(statusRoleSteps)
	.map(([role, step]) => `\t${role}: ${id}Scale.${step},`)
	.join('\n')}
})`,
	)
	return `// Generated by scripts/generate-scales.mjs. Do not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import { ${statuses.map(([id]) => id).join(', ')} } from './status.stylex'
import {
${statuses.map(([id]) => `\t${id}Scale,`).join('\n')}
} from './status-scales.stylex'

// The status roles on their scales, Radix Themes' step usage like \`brandRoles\`
// (brand-roles.stylex.ts). Declared beside the scale theme (never above it), so
// the references resolve to that scale: an app that recolors one status applies
// its own scale theme and the matching \`<name>Roles\`. Opt-in, like the scales.

${themes.join('\n\n')}

/** All four, for a scale bundle. */
export const statusRoles = [${statuses.map(([id]) => `${id}Roles`).join(', ')}]
`
}

function renderStatusThemes() {
	const modeTheme = (id, radixName, ff, mode) =>
		themeExport(
			`${id}${capitalize(mode)}`,
			id,
			mode === 'system'
				? systemEntries(
						statusRoleEntries(radixName, 'light', ff.light),
						statusRoleEntries(radixName, 'dark', ff.dark),
					)
				: statusRoleEntries(radixName, mode, ff[mode]),
		)
	const themes = ['light', 'dark', 'system'].flatMap((mode) =>
		statuses.map(([id, radixName, ff]) => modeTheme(id, radixName, ff, mode)),
	)
	const bundle = (mode) =>
		`export const status${capitalize(mode)} = [${statuses.map(([id]) => `${id}${capitalize(mode)}`).join(', ')}]`
	return `// Generated by scripts/generate-scales.mjs from @radix-ui/colors (MIT): the
// four status role groups per mode (light, dark, and system as light-dark()
// pairs). FF's own solid fills are \`primary\` (see status.stylex.ts). Every
// stock mode bundle (themes.stylex.ts, grays/<id>.stylex.ts, grayRoles)
// carries one, so the default theme owns the status CSS: roles only, not the
// scales (status-scale-themes.stylex.ts). Do not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import { ${statuses.map(([id]) => id).join(', ')} } from './status.stylex'

${themes.join('\n\n')}

${['light', 'dark', 'system'].map(bundle).join('\n')}
`
}

function renderStatusScaleThemes() {
	const modeTheme = (id, radixName, ff, mode) =>
		themeExport(
			`${id}Scale${capitalize(mode)}`,
			`${id}Scale`,
			mode === 'system'
				? systemEntries(
						statusEntries(radixName, 'light', ff.light),
						statusEntries(radixName, 'dark', ff.dark),
					)
				: statusEntries(radixName, mode, ff[mode]),
		)
	const themes = ['light', 'dark', 'system'].flatMap((mode) =>
		statuses.map(([id, radixName, ff]) => modeTheme(id, radixName, ff, mode)),
	)
	const bundle = (mode) =>
		`export const statusScale${capitalize(mode)} = [${statuses.map(([id]) => `${id}Scale${capitalize(mode)}`).join(', ')}, ...statusRoles]`
	return `// Generated by scripts/generate-scales.mjs from @radix-ui/colors (MIT): the
// four status scales per mode (light, dark, and system as light-dark() pairs),
// each bundle with the roles mapped onto them. Opt-in: apply a bundle after the
// mode bundle (\`themes.light\`) to read raw steps (\`dangerScale.step3\`); the
// roles then equal the stock ones. Do not edit; rerun the script.
import * as stylex from '@stylexjs/stylex'

import { statusRoles } from './status-roles.stylex'
import {
${statuses.map(([id]) => `\t${id}Scale,`).join('\n')}
} from './status-scales.stylex'

${themes.join('\n\n')}

${['light', 'dark', 'system'].map(bundle).join('\n')}
`
}

// Run as a script, not when a test imports `accents`.
if (import.meta.main) {
	const outputs = [
		...stockBrands.map(([id, name, roles]) => [
			path.join(brandDir, `${id}.stylex.ts`),
			renderBrand(id, name, roles),
		]),
		...grays.map((gray) => [
			path.join(grayDir, `${gray}.stylex.ts`),
			renderGray(gray),
		]),
		[catalogTarget, renderCatalog()],
		[swatchTarget, renderSwatches()],
		[systemTarget, renderSystem()],
		[systemShadowTarget, renderSystemShadows()],
		[grayRolesTarget, renderGrayRoles()],
		[statusVarsTarget, renderStatusVars()],
		[statusRolesTarget, renderStatusRoles()],
		[statusThemesTarget, renderStatusThemes()],
		[statusScalesTarget, renderStatusScaleVars()],
		[statusScaleThemesTarget, renderStatusScaleThemes()],
	]
	const expected = new Set(outputs.map(([file]) => file))
	const strays = [brandDir, grayDir].flatMap((dir) =>
		existsSync(dir)
			? readdirSync(dir)
					.map((file) => path.join(dir, file))
					.filter((file) => !expected.has(file))
			: [],
	)
	if (process.argv.includes('--check')) {
		const stale = outputs.filter(
			([file, output]) =>
				!existsSync(file) || readFileSync(file, 'utf8') !== output,
		)
		for (const [file] of stale)
			console.error(
				`${path.relative(root, file)} is stale: bun scripts/generate-scales.mjs`,
			)
		for (const file of strays)
			console.error(`${path.relative(root, file)} is not generated; remove it`)
		if (stale.length || strays.length) process.exit(1)
	} else {
		for (const dir of [brandDir, grayDir]) mkdirSync(dir, { recursive: true })
		for (const [file, output] of outputs) writeFileSync(file, output)
		for (const file of strays) rmSync(file)
	}
}
