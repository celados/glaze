import type { JSX } from '@solidjs/web'
import type {
	CompiledStyles,
	InlineStyles,
	StyleXArray,
	StyleXStyles,
} from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'
import { DEV } from 'solid-js'

import { isElement } from '../utils/dom'

// `@celados/glaze/stylex/compose`: what the style-function modules
// (`@celados/glaze/stylex/<name>`) are built from, and what an app needs to
// layer them onto a UI SDK part of its own.
//
// - `toSolid(stylex.props(...))`: StyleX's style object under Solid's names
//   (`{ class, style }`). Every style function returns this form; it is never
//   `stylex.attrs()`, whose `style` is CSS text.
// - `part` / `bindParts`: a component's parts as `(...styles) => props`
//   functions, the app's styles last.
// - `withStyleX` and `chain`: Glaze's class, style and handler beside the app's
//   on one UI SDK part. UI SDK already merges a part's props with what it is
//   given (docs: `@ui-sdk/solid` `custom-parts.md`, "Merge Props"); these cover
//   what Glaze adds on the same element.
// - `isSlot`: whether a resolved child is a given Glaze part.

type Event<T, E extends globalThis.Event> = E & {
	currentTarget: T
	target: Element
}

/**
 * The app's handler (a function or Solid's bound `[fn, data]`), then Glaze's.
 * Glaze's reads `event.defaultPrevented` where an app should be able to stop
 * it.
 */
export function chain<T, E extends globalThis.Event>(
	app: JSX.EventHandlerUnion<T, E> | undefined,
	glaze: (event: Event<T, E>) => void,
) {
	return (event: Event<T, E>) => {
		if (typeof app === 'function') app(event)
		else if (app) app[0](app[1], event)
		glaze(event)
	}
}

/**
 * What `stylex.props(...)` returns: a class and, for dynamic styles, the inline
 * custom properties as an object. Glaze reads this form, not `stylex.attrs()`,
 * whose `style` is CSS text: a value with `;` inside quotes or parentheses
 * (`url("data:image/svg+xml;base64,…")`) cannot be split back into declarations
 * safely, so styles stay structured end to end.
 */
export type StyleXProps = Readonly<{
	className?: string
	style?: Readonly<Record<string, string | number>>
	'data-style-src'?: string
}>

/**
 * What every style function returns, ready to spread on an element or a UI SDK
 * part: the StyleX class and, for dynamic styles, the inline properties as an
 * object (Solid's `style` form).
 */
export type StyleProps = {
	class?: string
	style?: JSX.CSSProperties
}

/**
 * One extra argument of a style function: whatever `stylex.props` accepts (a
 * compiled style, `false`/`null`, a nested array) including a theme from
 * `stylex.createTheme(group, {...})`, whose class lands on the element so its
 * variables rescope it. Typed from `stylex.props`, not `StyleXStyles`: StyleX's
 * `StyleXStyles` rejects a compiled style whose pseudo-element nests a
 * condition, such as `touch.target`'s `::after`.
 */
export type StyleArg = StyleXArray<
	| CompiledStyles
	| Readonly<[CompiledStyles, InlineStyles]>
	| false
	| null
	| undefined
>

/**
 * `stylex.props(...)` under Solid's names: `className` becomes `class`, the
 * inline style keeps its object form with custom properties as they are and
 * other keys kebab-cased. Empty fields are left out, so a spread never clears a
 * `class` or `style` set before it.
 */
export function toSolid(props: StyleXProps): StyleProps {
	const result: StyleProps = {}
	if (props.className) result.class = props.className
	const style = solidStyle(props.style)
	if (style) result.style = style
	return result
}

/** Fixed `data-*` attributes of a part (`data-slot`, `data-status`, ...). */
export type DataAttrs = { [name: `data-${string}`]: string | undefined }

export type PartDef = {
	/** Ordered styles; falsy entries are skipped by StyleX. */
	readonly styles: readonly unknown[]
	/** Fixed attributes of the part. */
	readonly attrs?: DataAttrs
}

export type PartDefs<Name extends string> = Record<Name, PartDef>

/** What a part function returns: its `class` / `style` plus its `data-*`. */
export type PartProps = StyleProps & DataAttrs

/** One function per part: `(...styles) => props`, ready to spread. */
export type Parts<Name extends string> = {
	readonly [P in Name]: (...styles: StyleArg[]) => PartProps
}

export const part = (
	styles: readonly unknown[],
	attrs?: DataAttrs,
): PartDef => ({ styles, attrs })

/**
 * Turns part definitions into part functions. The part's own styles come first,
 * so the extra arguments compose after them and win conflicts.
 */
export function bindParts<Name extends string>(
	defs: PartDefs<Name>,
): Parts<Name> {
	const bound = {} as Record<string, (...styles: StyleArg[]) => PartProps>
	for (const name of Object.keys(defs) as Name[]) {
		const def = defs[name]
		bound[name] = (...extra) => ({
			...def.attrs,
			...toSolid(stylex.props(...(def.styles as StyleXStyles[]), ...extra)),
		})
	}
	return bound as Parts<Name>
}

/**
 * Part functions from a module's ordered style lists (`<name>StyleList(...)`)
 * and each part's fixed attributes: the style functions are the lists through
 * `stylex.props`, the app's styles last.
 */
export function bindStyleList<Name extends string>(
	list: Readonly<Record<Name, readonly unknown[]>>,
	attrs: Partial<Record<Name, DataAttrs>> = {},
): Parts<Name> {
	const defs = {} as Record<Name, PartDef>
	for (const name of Object.keys(list) as Name[])
		defs[name] = part(list[name], attrs[name])
	return bindParts(defs)
}

type OrState<State, Value> = Value | ((state: State) => Value)

/** An inline style as Solid and UI SDK take it: an object or CSS text. */
export type InlineStyle = JSX.CSSProperties | string

/**
 * A part's `class` and `style` as UI SDK takes them: a value, or a function of
 * the part's state.
 */
type AppStyling<State> = {
	readonly class?: OrState<State, JSX.ClassValue | undefined>
	readonly style?: OrState<State, InlineStyle | undefined>
}

const kebab = (name: string) =>
	name.startsWith('--')
		? name
		: name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/**
 * StyleX's inline style under the names Solid sets: custom properties as they
 * are, other keys kebab-cased (as `stylex.attrs()` names them).
 */
function solidStyle(style: StyleXProps['style']) {
	if (!style) return undefined
	const entries = Object.entries(style)
	if (entries.length === 0) return undefined
	const result: Record<string, string> = {}
	for (const [name, value] of entries) result[kebab(name)] = String(value)
	return result as JSX.CSSProperties
}

let warned = false

/**
 * Says once, in a development build, that a `style` written as CSS text met a
 * recipe's inline properties. `DEV` is `undefined` in Solid's production
 * builds, browser and server, so a bundler drops the branch and the message.
 * The flag is the module's: one warning per page, and per server process.
 */
function warnTextStyle() {
	if (!DEV || warned) return
	warned = true
	console.warn(
		'[glaze] A part got `style` as CSS text beside a dynamic `styles` recipe. ' +
			'Solid rewrites the whole inline style when either changes, which drops ' +
			'what UI SDK or motion wrote inline (a popup loses its position). ' +
			'Pass `style` as an object or a function returning one.',
	)
}

/**
 * Glaze's inline style (StyleX's object) first, the app's after it, so an app
 * declaration wins over a Glaze one of the same name. Objects merge by key and
 * stay objects: Solid then updates single properties and leaves the ones motion
 * or UI SDK write inline alone. An app style written as CSS text is kept as
 * text: Glaze's declarations are serialized once in front of it and nothing is
 * parsed. Text keeps Solid's text semantics: when it changes (here, also when a
 * dynamic recipe's value changes) Solid rewrites the whole inline style, which
 * drops what UI SDK wrote inline (a popup's position). Beside a dynamic
 * `styles` recipe, pass `style` as an object or a function returning one; a
 * development build warns once when text is passed there.
 *
 * On a plain element, after a style function's spread: `<div {...rest}
 * {...attrs()} class={[attrs().class, props.class]}
 * style={mergeStyle(attrs().style, props.style)}>`, so neither the app's style
 * nor a dynamic style's variables are lost.
 */
export function mergeStyle(
	own: JSX.CSSProperties | undefined,
	// `false` is Solid's "remove the attribute" (`RemoveAttribute`): no app style.
	app: InlineStyle | false | null | undefined,
): InlineStyle | undefined {
	if (!own) return app || undefined
	if (app == null || app === false || app === '') return own
	if (typeof app === 'string') {
		warnTextStyle()
		return `${Object.entries(own)
			.map(([name, value]) => `${name}:${value}`)
			.join(';')};${app}`
	}
	return { ...own, ...app }
}

/**
 * Glaze's StyleX styling and the app's `class` / `style` on one part: `{ class,
 * style }` to spread on it, both functions of the part's state (UI SDK's
 * function forms), read lazily so everything stays reactive.
 *
 * - `class`: Glaze's StyleX class first, then the app's (a value or a function of
 *   state).
 * - `style`: {@link mergeStyle} of the inline custom properties a dynamic StyleX
 *   style writes and the app's style (an object, CSS text, or a function of
 *   state returning either).
 *
 * `glaze` is a part function's call (`() => sw.track(props.styles)`, already `{
 * class, style }`) or `() => stylex.props(...)` (the components not yet on
 * `stylex/<name>` modules), and receives the part's state, so a recipe may
 * depend on it.
 */
export function withStyleX<State>(
	glaze: (state: State) => StyleProps | StyleXProps,
	app: AppStyling<State>,
) {
	const read = <V>(value: OrState<State, V>, state: State): V =>
		typeof value === 'function' ? (value as (state: State) => V)(state) : value
	const own = (state: State): StyleProps => {
		const props = glaze(state)
		return 'className' in props || !('class' in props)
			? toSolid(props as StyleXProps)
			: (props as StyleProps)
	}
	return {
		class: (state: State): JSX.ClassValue => [
			own(state).class,
			read(app.class, state),
		],
		style: (state: State): InlineStyle | undefined =>
			mergeStyle(own(state).style, read(app.style, state)),
	}
}

// A server-rendered node's opening tag, through its last attribute. Values are
// double-quoted with `"` escaped (a quoted run never ends early), or bare like
// the hydration key (`_hk=0a1`).
const openingTag = /^<[^\s/>]+(?:\s+[^\s=/>]+(?:=(?:"[^"]*"|[^\s"'=<>`]+))?)*/

/**
 * Whether a resolved child is the element of the Glaze part `slot` (its
 * `data-slot`). On the client a resolved child is the element; on the server it
 * is markup (`{ t }`), whose opening tag is read instead. Both sides must
 * agree: a part's layout decided from it is hydrated, not re-rendered.
 */
export const isSlot = (node: unknown, slot: string) => {
	if (isElement(node)) return node.getAttribute('data-slot') === slot
	const markup = (node as { t?: unknown } | null)?.t
	if (typeof markup !== 'string') return false
	const tag = openingTag.exec(markup)?.[0] ?? ''
	return tag.includes(` data-slot="${slot}"`)
}
