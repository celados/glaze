// React-shaped inline styles (camelCase keys, numbers as px) as DOM/Solid style objects (CSS
// property names, strings). The migration writes its inline styles React's way; converting them
// once at module scope keeps the ported constants next to their source while Solid receives what
// it expects (Solid sets `style` keys verbatim and never appends `px`).

const UNITLESS = new Set([
	'opacity',
	'fontWeight',
	'flex',
	'flexGrow',
	'flexShrink',
	'zIndex',
	'lineHeight',
	'order',
	'zoom',
	'fillOpacity',
	'strokeOpacity',
	'stopOpacity',
	'floodOpacity',
	'animationIterationCount',
])

const kebab = (key: string): string =>
	key.startsWith('--')
		? key
		: key
				.replace(/^(Webkit|Moz|ms)/, (v) => `-${v.toLowerCase()}`)
				.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

export type StyleInput = Readonly<
	Record<string, string | number | undefined | null>
>

/** `{ minWidth: 140, userSelect: 'none', '--x': '1' }` -> `{ 'min-width': '140px', 'user-select': 'none', '--x': '1' }`. */
export const cssOf = (
	style: StyleInput | undefined,
): Record<string, string> => {
	const out: Record<string, string> = {}
	if (!style) return out
	for (const [key, value] of Object.entries(style)) {
		if (value === undefined || value === null) continue
		out[kebab(key)] =
			typeof value === 'number' && !UNITLESS.has(key) && !key.startsWith('--')
				? `${value}px`
				: String(value)
	}
	return out
}
