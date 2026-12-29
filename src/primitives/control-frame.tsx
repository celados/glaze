import type { JSX } from '@solidjs/web'

import { Button } from '@ui-sdk/solid/button'
import {
	createContext,
	merge,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

// `@celados/glaze/primitives/control-frame`: the control frame, Glaze's own
// primitive (docs/ui-sdk-migration/utilisation-layer.md, "Control frame"). It
// is behavior only, no styles: the look is `@celados/glaze/stylex/control-frame`.
//
// The frame is the one box a control inside a Field draws around itself and its
// decorations (glyphs, a suffix, an action, the field's success tick). Any
// control can join it, Glaze's or the app's own:
//
//   <ControlFrame>                       a `<span data-slot="control-frame">`
//     <input data-frame-control />       the one direct child whose state the
//                                        frame draws (focus, disabled, invalid)
//     <FrameTick />                      while the Field says `success`
//     <FrameAction aria-label="Clear" /> UI SDK's button, disabled with the frame
//   </ControlFrame>
//
// - A press on the frame outside its control and its actions (`mousedown` on
//   the box's padding, a glyph, the suffix) focuses the control: the direct
//   child marked `data-frame-control`. Without one, the frame forwards nothing.
// - `locked` (the control is disabled or read-only) disables every
//   `FrameAction` inside: an action acts on the value.
// - `FieldFrameContext` is what Glaze's `Field` tells the controls inside it
//   (its success tick, the caption lines it reserves); `FrameTick` reads it.

/** What the controls inside a Field read from it (Glaze's design state). */
export type FieldFrame = {
	/** The field's `success`: the frame shows the tick while it is true. */
	success: () => boolean
	/** Caption lines the field keeps for its first error (0: none). */
	reserveMessage: () => number
	/** The field's control variant (`'bordered'`, `'borderless'`, or `'underline'`). */
	variant?: () => 'bordered' | 'borderless' | 'underline'
}

/** Provided by Glaze's `Field`; absent (`null`) outside one. */
export const FieldFrameContext = createContext<FieldFrame | null>(null)

/** The Field around a control, or `null` outside one. */
export const useFieldFrame = () => useContext(FieldFrameContext)

const FrameContext = createContext<{ locked: () => boolean } | null>(null)

export type ControlFrameProps = JSX.HTMLAttributes<HTMLSpanElement> & {
	/**
	 * The control cannot change its value (disabled or read-only): every
	 * `FrameAction` inside the frame is disabled too.
	 */
	locked?: boolean
}

// What a press on the frame leaves alone: its own interactive descendants.
const interactive = 'button, a, input, textarea, select, [tabindex]'

/**
 * The box around one control: a `<span data-slot="control-frame">` holding the
 * control (marked `data-frame-control`) and its decorations. A press on it
 * outside the control and its actions focuses the control, as on the box of a
 * native input. Its attributes and handlers land on the `<span>`; the app's
 * `onMouseDown` runs first and may `preventDefault()` the forwarding.
 */
export function ControlFrame(props: ControlFrameProps) {
	const rest = omit(props, 'locked', 'onMouseDown')
	const locked = () => !!props.locked
	return (
		<FrameContext value={{ locked }}>
			<span
				data-slot="control-frame"
				{...rest}
				onMouseDown={(event) => {
					const app = props.onMouseDown
					if (typeof app === 'function') app(event)
					else if (app) app[0](app[1], event)
					if (event.defaultPrevented) return
					const frame = event.currentTarget
					const control = frame.querySelector<HTMLElement>(
						':scope > [data-frame-control]',
					)
					const target = event.target as Element
					if (!control || control.contains(target)) return
					if (target !== frame && target.closest(interactive)) return
					event.preventDefault()
					control.focus()
				}}
			/>
		</FrameContext>
	)
}

/**
 * UI SDK's `Button` props verbatim (docs: `@ui-sdk/solid`
 * `components/button.md`): `onClick(event, details)`, `disabled`,
 * `focusableWhenDisabled`, `type`, `render` (a link: `render={(props) => <a
 * {...props} href="/forgot" />}`), and the `<button>`'s own attributes.
 */
export type FrameActionProps = ComponentProps<typeof Button>

/**
 * An action inside the frame (a reveal toggle, a clear): UI SDK's button,
 * disabled while its own `disabled` or the frame's `locked` says so. UI SDK
 * owns the disabled model: a disabled button leaves the tab order, a disabled
 * link does not navigate. Give an icon-only action an `aria-label`.
 */
export function FrameAction(props: FrameActionProps) {
	const frame = useContext(FrameContext)
	const merged = merge(props, {
		get disabled() {
			return !!props.disabled || !!frame?.locked()
		},
	})
	return <Button {...merged} />
}

export type FrameTickProps = Omit<
	JSX.SvgSVGAttributes<SVGSVGElement>,
	'children'
> & {
	/** The check's `<path>` styling (its draw-in is on the path). */
	path?: { class?: string; style?: JSX.CSSProperties | string }
}

/**
 * The field's success tick: a check glyph rendered while the Field around it
 * says `success`, hidden from assistive technology (decoration only). Its
 * `<path>` has `pathLength="1"`, so a dash offset from 1 to 0 draws it in.
 */
export function FrameTick(props: FrameTickProps) {
	const field = useFieldFrame()
	const rest = omit(props, 'path')
	return (
		<Show when={field?.success()}>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				data-slot="frame-tick"
				{...rest}
			>
				<path
					pathLength="1"
					d="M20 6 9 17l-5-5"
					class={props.path?.class}
					style={props.path?.style}
				/>
			</svg>
		</Show>
	)
}
