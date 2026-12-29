/**
 * The site's theme settings: the right panel's choices, kept in one cookie so
 * the server renders the visitor's theme in the first byte. Plain data and
 * parsing only; `theme.ts` maps it to Glaze's theme bundles.
 */

export const MODES = ['system', 'light', 'dark'] as const
export const GRAYS = [
	'neutral',
	'mauve',
	'slate',
	'sage',
	'olive',
	'sand',
] as const
export const BRANDS = [
	'default',
	'gold',
	'bronze',
	'brown',
	'yellow',
	'amber',
	'orange',
	'blood-orange',
	'red',
	'rose',
	'crimson',
	'pink',
	'plum',
	'purple',
	'violet',
	'iris',
	'indigo',
	'blue',
	'cyan',
	'teal',
	'jade',
	'green',
	'grass',
	'lime',
	'mint',
	'sky',
] as const
// By radius, as the panel lists them and its shortcut cycles them.
export const SHAPES = [
	'none',
	'sharp',
	'small',
	'rounded',
	'large',
	'pill',
] as const
export const SIZES = ['default', 'compact'] as const
export const SCALINGS = ['90%', '95%', '100%', '105%', '110%'] as const

export type Settings = {
	mode: (typeof MODES)[number]
	brand: (typeof BRANDS)[number]
	gray: (typeof GRAYS)[number]
	shape: (typeof SHAPES)[number]
	size: (typeof SIZES)[number]
	scaling: (typeof SCALINGS)[number]
}

export const DEFAULT_SETTINGS: Settings = {
	mode: 'system',
	brand: 'default',
	gray: 'neutral',
	shape: 'rounded',
	size: 'default',
	scaling: '100%',
}

const SETTINGS_COOKIE = 'glaze-site'

const pick = <T extends string>(
	allowed: readonly T[],
	value: unknown,
	fallback: T,
): T => (allowed.includes(value as T) ? (value as T) : fallback)

/** Settings from a `Cookie` header (or `document.cookie`); unknown values fall back. */
export function parseSettings(cookie: string | null | undefined): Settings {
	const raw = cookie
		?.split(/;\s*/)
		.find((part) => part.startsWith(`${SETTINGS_COOKIE}=`))
		?.slice(SETTINGS_COOKIE.length + 1)
	if (!raw) return DEFAULT_SETTINGS
	let fields: URLSearchParams
	try {
		fields = new URLSearchParams(decodeURIComponent(raw))
	} catch {
		return DEFAULT_SETTINGS // a malformed cookie is no cookie
	}
	const d = DEFAULT_SETTINGS
	return {
		mode: pick(MODES, fields.get('mode'), d.mode),
		brand: pick(BRANDS, fields.get('brand'), d.brand),
		gray: pick(GRAYS, fields.get('gray'), d.gray),
		shape: pick(SHAPES, fields.get('shape'), d.shape),
		size: pick(SIZES, fields.get('size'), d.size),
		scaling: pick(SCALINGS, fields.get('scaling'), d.scaling),
	}
}

/**
 * One string per distinct set of settings, fields in a fixed order: the
 * cookie's value, and the part of a page's edge cache key that follows the
 * visitor's theme (key.ts).
 */
export function settingsKey(settings: Settings): string {
	const { mode, brand, gray, shape, size, scaling } = settings
	return encodeURIComponent(
		new URLSearchParams({ mode, brand, gray, shape, size, scaling }).toString(),
	)
}

/** A `Cookie` header that carries `settings` and nothing else. */
export function settingsCookieHeader(settings: Settings): string {
	return `${SETTINGS_COOKIE}=${settingsKey(settings)}`
}

/** The `document.cookie` assignment that stores `settings` for a year. */
export function settingsCookie(settings: Settings): string {
	return `${settingsCookieHeader(settings)}; Path=/; Max-Age=31536000; SameSite=Lax`
}
