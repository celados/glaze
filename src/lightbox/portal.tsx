import type { JSX } from '@solidjs/web'

import { Portal } from '@solidjs/web'
import {
	createContext,
	createMemo,
	createSignal,
	omit,
	onSettled,
	Show,
	useContext,
} from 'solid-js'

import type { Ref } from './ref'

import { useLightboxContext } from './context'
import { LightboxDocumentCssVars } from './lightbox-css-vars'
import { LightboxPortalDataAttributes } from './lightbox-data-attributes'
import { callUserRef, styleObject } from './part-utils'
import { resolveViewTransitionTiming } from './vt-timing'

type PortalContainer =
	| Element
	| ShadowRoot
	| Ref<Element | ShadowRoot | null>
	| null

interface LightboxPortalContextValue {
	/** Mirrors the `keepMounted` prop on `LightboxPortal`. */
	keepMounted: () => boolean
}

const LightboxPortalContext = createContext<LightboxPortalContextValue>({
	keepMounted: () => false,
})

function useLightboxPortalContext(): LightboxPortalContextValue {
	return useContext(LightboxPortalContext)
}

type LightboxPortalProps = JSX.IntrinsicElements['div'] & {
	/**
	 * Where to mount the portal host. Defaults to `document.body`.
	 * Pass `null` to render the host in place (no portal).
	 * A `Ref` is resolved once after mount if it has no node yet.
	 * @default document.body
	 */
	container?: PortalContainer
	/**
	 * Keep Portal, Backdrop, and Content mounted while the lightbox is closed.
	 * Closed ("parked") nodes stay in the DOM but are inert and non-interactive
	 * (`visibility: hidden`, `pointer-events: none`) so they don't block the page.
	 *
	 * Useful for warm reopen of expensive destinations (e.g. map iframes)
	 * without remounting them on every open. Style a stacking level on the
	 * Portal host yourself when using it.
	 * @default false
	 */
	keepMounted?: boolean
	children?: JSX.Element
}

type ResolvedTarget = Element | ShadowRoot | 'inplace'

function isRefObject(
	value: PortalContainer | undefined,
): value is Ref<Element | ShadowRoot | null> {
	return typeof value === 'object' && value !== null && 'current' in value
}

function resolvePortalTarget(
	container: PortalContainer | undefined,
): ResolvedTarget | null {
	if (container === null) return 'inplace'
	if (container === undefined) {
		return typeof document !== 'undefined' ? document.body : null
	}
	if (isRefObject(container)) {
		return container.current
	}
	return container
}

/**
 * Portals `LightboxBackdrop` and `LightboxContent` out of the tree into a host
 * element (default: `document.body`), matching Base UI Dialog.
 *
 * Stacking: put `isolation: isolate` on the app layout root; with
 * `keepMounted`, set `z-index` on the Portal host. Inside the portal, document
 * order is enough (Backdrop before Content).
 */
function LightboxPortal(props: LightboxPortalProps): JSX.Element {
	const ctx = useLightboxContext()
	const others = omit(
		props,
		'children',
		'container',
		'keepMounted',
		'class',
		'style',
		'ref',
	)

	// Bumped once after mount so a `Ref` container that was null while the
	// tree rendered is resolved after its node exists (React did it in a layout
	// effect).
	const [resolveTick, setResolveTick] = createSignal(0)
	const target = createMemo(() => {
		resolveTick()
		return resolvePortalTarget(props.container)
	})
	onSettled(() => {
		const container = props.container
		if (isRefObject(container) && container.current && target() === null) {
			setResolveTick((tick) => tick + 1)
		}
	})

	const keepMounted = () => props.keepMounted ?? false
	const contextValue: LightboxPortalContextValue = { keepMounted }

	// Publish the Root's `viewTransition` preset timing as CSS vars on the
	// portal host, so skins have ONE motion clock for open/close fades: during
	// a morph the same vars exist on documentElement (written per-transition,
	// same values), and here they cover everything else: non-VT browsers,
	// reduced motion, low-end fallback opens. Scoped to the host (not :root)
	// so multiple Roots with different presets never fight.
	const timing = createMemo(() =>
		resolveViewTransitionTiming(ctx.transitionPreset()),
	)
	const hostStyle = (): JSX.CSSProperties =>
		({
			[LightboxDocumentCssVars.vtDuration]: `${timing().duration}ms`,
			[LightboxDocumentCssVars.vtEasing]: timing().cssEasing,
			[LightboxDocumentCssVars.vtRootEasing]: timing().cssRootEasing,
			...styleObject(props.style),
		}) as JSX.CSSProperties

	const host = () => (
		<div
			ref={(node) => callUserRef(props.ref, node)}
			class={props.class}
			style={hostStyle()}
			// Carry the Root's `dir` across the portal boundary. Without this the
			// host lands on `document.body` and inherits the page's direction, so
			// `dir="rtl"` would mirror behavior inside an LTR box. Before the
			// spread, so an explicit `dir` on Portal still wins.
			dir={ctx.dirAttribute()}
			{...others}
			{...{ [LightboxPortalDataAttributes.portal]: '' }}
		>
			{props.children}
		</div>
	)

	return (
		<Show when={(ctx.mounted() || keepMounted()) && target() !== null}>
			<LightboxPortalContext value={contextValue}>
				{(() => {
					const resolved = target()
					if (resolved === 'inplace') return host()
					return <Portal mount={resolved as Element}>{host()}</Portal>
				})()}
			</LightboxPortalContext>
		</Show>
	)
}

export { LightboxPortal, useLightboxPortalContext }
export type { LightboxPortalProps }
