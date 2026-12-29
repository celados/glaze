/**
 * `LightboxTrigger`, ported from ramka's `lightbox-trigger.tsx`: the button
 * that opens the lightbox at its item, and the element the open and close
 * morphs start from and land on.
 */
import type { JSX } from '@solidjs/web'

import {
	createContext,
	createEffect,
	createMemo,
	omit,
	onSettled,
	useContext,
} from 'solid-js'

import { useLightboxContext, type LightboxTriggerRegistration } from './context'
import { LightboxTriggerDataAttributes } from './lightbox-data-attributes'
import {
	MORPH_TARGET_HIDE_CSS,
	MORPH_TARGET_HIDE_MARKER,
} from './morph-target-hide'
import { ensureLibrarySheet } from './vt-style-sheets'

export type LightboxCrossfade = 'open' | 'close' | 'both'

/** What a trigger's function child receives. `open` and `active` are live. */
export interface LightboxTriggerRenderState {
	/** Mark the thumbnail `<img>`: it bridges the open morph as a placeholder. */
	imageRef: (node: HTMLImageElement | null) => void
	/** Mark the element the morph captures, when it is not the trigger itself. */
	morphRef: (node: HTMLElement | null) => void
	readonly open: boolean
	readonly active: boolean
}

const LightboxTriggerContext = createContext<LightboxTriggerRenderState | null>(
	null,
)

/** The enclosing trigger's render state, for a thumbnail component nested in it. */
export function useOptionalLightboxTriggerContext(): LightboxTriggerRenderState | null {
	return useContext(LightboxTriggerContext)
}

export interface LightboxTriggerProps extends Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children' | 'ref'
> {
	/** The `itemId` of the `LightboxItem` this trigger opens. */
	itemId: string
	/** Items this trigger stands in for (a "+N" tile): closes from them land here. */
	overflowItemIds?: readonly string[]
	/**
	 * Dissolve the trigger's snapshot into the item instead of morphing its
	 * pixels, on open, close or both (for a tile whose content differs).
	 */
	crossfade?: LightboxCrossfade
	ref?: (el: HTMLButtonElement) => void
	children?: JSX.Element | ((state: LightboxTriggerRenderState) => JSX.Element)
}

let triggerCount = 0

export function LightboxTrigger(props: LightboxTriggerProps): JSX.Element {
	const ctx = useLightboxContext()
	const others = omit(
		props,
		'itemId',
		'overflowItemIds',
		'crossfade',
		'children',
		'ref',
	)
	const id = `lightbox-trigger-${++triggerCount}`

	let element: HTMLButtonElement | null = null
	let imageNode: HTMLImageElement | null = null
	let morphNode: HTMLElement | null = null
	let registration: LightboxTriggerRegistration | null = null

	const syncRegistration = () => {
		if (!registration) return
		registration.element = element
		registration.image = imageNode
		registration.morphElement = morphNode
		ctx.touchTrigger(registration)
	}

	const resolvedIndex = createMemo(() => {
		ctx.registryVersion()
		return ctx.indexOfItemId(props.itemId)
	})
	const open = createMemo(
		() =>
			ctx.open() &&
			resolvedIndex() !== undefined &&
			ctx.openingElement() === element,
	)
	const active = createMemo(
		() =>
			ctx.open() &&
			resolvedIndex() !== undefined &&
			ctx.activeIndex() === resolvedIndex(),
	)
	const morphTarget = createMemo(
		() => element !== null && ctx.morphTargetElement() === element,
	)

	// The morph-target attribute goes on the morph element (or the trigger).
	let morphTargetAttrEl: HTMLElement | null = null
	let isMorphTarget = false
	const syncMorphTargetAttribute = (on: boolean) => {
		const triggerEl = element
		const morphEl = morphNode ?? triggerEl
		const prev = morphTargetAttrEl
		const attr = LightboxTriggerDataAttributes.morphTarget
		if (prev && prev !== morphEl) prev.removeAttribute(attr)
		if (triggerEl && triggerEl !== morphEl) triggerEl.removeAttribute(attr)
		if (on && morphEl) {
			morphEl.setAttribute(attr, '')
			morphTargetAttrEl = morphEl
		} else {
			morphEl?.removeAttribute(attr)
			morphTargetAttrEl = null
		}
	}

	const imageRef = (node: HTMLImageElement | null) => {
		imageNode = node
		syncRegistration()
	}
	const morphRef = (node: HTMLElement | null) => {
		morphNode = node
		syncRegistration()
		if (isMorphTarget) syncMorphTargetAttribute(true)
	}

	createEffect(
		() => [props.itemId, props.overflowItemIds?.join('\u0000') ?? ''] as const,
		([itemId, overflowKey]) => {
			const reg: LightboxTriggerRegistration = {
				id,
				itemId,
				overflowItemIds: overflowKey ? overflowKey.split('\u0000') : undefined,
				element,
				image: imageNode,
				morphElement: morphNode,
			}
			registration = reg
			return ctx.registerTrigger(reg)
		},
	)

	createEffect(
		() => morphTarget(),
		(on) => {
			isMorphTarget = on
			syncMorphTargetAttribute(on)
			return () => {
				isMorphTarget = false
				if (morphTargetAttrEl) {
					morphTargetAttrEl.removeAttribute(
						LightboxTriggerDataAttributes.morphTarget,
					)
					morphTargetAttrEl = null
				}
			}
		},
	)

	onSettled(() => {
		ensureLibrarySheet(MORPH_TARGET_HIDE_MARKER, () => MORPH_TARGET_HIDE_CSS)
	})

	const renderState: LightboxTriggerRenderState = {
		imageRef,
		morphRef,
		get open() {
			return open()
		},
		get active() {
			return active()
		},
	}

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (
		event,
	) => {
		const userClick = props.onClick
		if (typeof userClick === 'function') userClick(event)
		if (event.defaultPrevented) return
		if (registration) ctx.openFromTrigger(registration)
	}

	const children = () => {
		const child = props.children
		return typeof child === 'function' ? child(renderState) : child
	}

	return (
		<LightboxTriggerContext value={renderState}>
			<button
				type="button"
				aria-haspopup="dialog"
				aria-expanded={open() ? 'true' : 'false'}
				aria-controls={open() ? `${ctx.baseId}-content` : undefined}
				{...others}
				ref={(el) => {
					element = el
					syncRegistration()
					props.ref?.(el)
				}}
				onClick={handleClick}
				data-ramka-trigger=""
				data-crossfade={props.crossfade}
				data-popup-open={open() ? '' : undefined}
				data-active={active() ? '' : undefined}
			>
				{children()}
			</button>
		</LightboxTriggerContext>
	)
}
