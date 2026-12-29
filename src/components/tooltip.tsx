import * as Sdk from '@ui-sdk/solid/tooltip'
import {
	createContext,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { TooltipStyleOptions } from '../stylex/tooltip'

import { withStyleX } from '../stylex/compose'
import { tooltipStyle, tooltipStyleList } from '../stylex/tooltip'
import { KeyCaps } from './kbd'

// The Fluid tooltip on UI SDK's Tooltip (docs/ui-sdk-migration/components/tooltip.md):
// a few words that name or describe a control. UI SDK owns the `tooltip` role
// and its wiring (it names a trigger without a name, else describes it), the
// delay and the grouping (once one is open the next opens at once, one at a
// time), keyboard focus, Escape, the safe path onto it, placement and
// presence. Glaze adds the look: the inverted label, the shortcut keycaps and
// the anchored popup motion's `fast` tier, in CSS. Built from public layers
// only: `primitives/tooltip` and `stylex/tooltip`.

export {
	createTooltipController,
	type TooltipContentState,
	type TooltipController,
	type TooltipOpenChangeReason,
	type TooltipPayloadChangeReason,
	type TooltipTriggerState,
} from '@ui-sdk/solid/tooltip'

// Whether the root has a `shortcut`, so the label shows its keycap.
const ShortcutContext = createContext<() => string | undefined>(() => undefined)

export type TooltipProps = ComponentProps<typeof Sdk.Tooltip>

/**
 * UI SDK's `Tooltip`, unchanged: `open` / `defaultOpen` / `onOpenChange(open,
 * details)`, `delay` (600ms) and `closeDelay`, `disabled`, `toggleable`,
 * `closeOnPress`, `type` (`label` or `description`; guessed from the trigger),
 * `shortcut` (a hint the label shows as a keycap; it binds no keys), and
 * `controller` (`createTooltipController()`) for one tooltip shared by many
 * triggers.
 */
export function Tooltip(props: TooltipProps) {
	return (
		<ShortcutContext value={() => props.shortcut}>
			<Sdk.Tooltip {...props} />
		</ShortcutContext>
	)
}

export type TooltipTriggerProps = ComponentProps<typeof Sdk.TooltipTrigger>

/**
 * The control the tooltip names or describes, a `<button>`; compose a Glaze
 * button, or another component's trigger (a `PopoverTrigger`), through
 * function-form `render`. A disabled control that needs its tooltip uses
 * `aria-disabled` instead of `disabled`.
 */
export function TooltipTrigger(props: TooltipTriggerProps) {
	return <Sdk.TooltipTrigger {...props} />
}

type TooltipContentOwn = {
	/** Pins the label to one density step; omitted, it follows the size theme. */
	size?: TooltipStyleOptions['size']
	/** StyleX overrides for the label, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (placement `side` / `align` / `sideOffset` /
 * `alignOffset` / `collisionPadding` / `anchor`, `container`, `render`, every
 * native attribute and handler), plus Glaze's style props. Keep `children`
 * plain text: a tooltip cannot be focused.
 */
export type TooltipContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.TooltipContent<Payload>>,
	keyof TooltipContentOwn
> &
	TooltipContentOwn

/**
 * The label: the inverted fill in the caption size, at most 240px wide, above
 * its trigger by default, fading and scaling in from it on the fast spring (and
 * opening at once, with no enter, right after another tooltip). With the root's
 * `shortcut`, its keys follow the text as inverted caps, one per key
 * (`KeyCaps`).
 */
export function TooltipContent<Payload = unknown>(
	props: TooltipContentProps<Payload>,
) {
	const rest = omit(props, 'size', 'styles', 'class', 'style', 'children')
	const shortcut = useContext(ShortcutContext)
	const look = () => tooltipStyle({ size: props.size })
	return (
		<Sdk.TooltipContent<Payload>
			{...rest}
			{...withStyleX(() => look().content(props.styles), props)}
		>
			{(state: Sdk.TooltipContentState<Payload>) => {
				const children = props.children
				return (
					<>
						{typeof children === 'function' ? children(state) : children}
						<Show when={shortcut()}>
							{(keys) => (
								<Sdk.TooltipShortcut
									render={(part) => (
										<KeyCaps
											{...part}
											keys={keys()}
											styles={tooltipStyleList().shortcutCaps}
											capStyles={tooltipStyleList().shortcutCap}
										/>
									)}
								/>
							)}
						</Show>
					</>
				)
			}}
		</Sdk.TooltipContent>
	)
}
