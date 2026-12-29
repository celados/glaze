import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/button'
import { merge, omit, Show, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { ButtonStyleOptions } from '../stylex/button'
import type { StyleArg } from '../stylex/compose'

import { buttonStyle, buttonStyleList } from '../stylex/button'
import { withStyleX } from '../stylex/compose'
import { KeyCaps } from './kbd'

// Fluid Functionalism Button on UI SDK's Button
// (docs/ui-sdk-migration/components/button.md). UI SDK owns presses (mouse,
// keyboard Enter/Space, form submit/reset), async `onClick` pending state
// (`aria-busy`, `aria-disabled`, `data-pending`, `pendingAnnouncement`),
// `focusableWhenDisabled`, and tag passthrough via `render`. Glaze owns the
// centered inline-flex slot layout, 1px press-collapse surface, hover icon
// stroke cue, shortcut key caps, and CSS spinner. Built from public layers
// only: `@ui-sdk/solid/button`, `stylex/button`, and `kbd`.

export type {
	ButtonActionDetails,
	ButtonApi,
	ButtonPrimitive,
	ButtonState,
} from '@ui-sdk/solid/button'
export type { ButtonSize, ButtonVariant } from '../stylex/button'

type ButtonOwn = Pick<
	ButtonStyleOptions,
	'variant' | 'size' | 'shape' | 'color' | 'highContrast' | 'active' | 'wrap'
> & {
	/**
	 * The visible label; it names the button. Omit it for a square glyph-only
	 * button (paired with `leadingIcon`) and name the control with `aria-label`
	 * or `aria-labelledby`.
	 */
	label?: string
	/**
	 * A leading glyph (decorative, `aria-hidden="true"`). When `label` is
	 * omitted, this glyph centers inside the square icon-only button.
	 */
	leadingIcon?: IconComponent
	/**
	 * A trailing glyph (decorative, `aria-hidden="true"`). Ignored when `label`
	 * is omitted.
	 */
	trailingIcon?: IconComponent
	/**
	 * Display-only keyboard shortcut hint in UI SDK syntax (`'mod+k'`,
	 * `'mod+enter'`), drawn as Fluid key caps (`aria-hidden="true"`). Does not
	 * bind a global key listener; apps that bind the shortcut add
	 * `aria-keyshortcuts` themselves. Ignored when `label` is omitted.
	 */
	shortcut?: string
	/**
	 * External busy state (for example while an async form `onSubmit` runs).
	 * Fades the content in place while preserving width, draws the CSS spinner,
	 * blocks activation, and keeps the button focusable (`focusableWhenDisabled`)
	 * unless `disabled` is also true or `focusableWhenDisabled={false}` is
	 * passed. `pendingAnnouncement` applies only to UI SDK's built-in async
	 * `onClick` pending state, not external `loading`.
	 */
	loading?: boolean
	/**
	 * StyleX overrides for the button root, composed after Glaze's. A dynamic
	 * style's inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Button` props verbatim (docs: `@ui-sdk/solid`
 * `components/button.md`): `onClick` (returning a Promise keeps the button
 * pending until it settles), `disabled`, `focusableWhenDisabled`, `type`
 * (default `'button'`), `pendingAnnouncement`, `debug`, `render` (e.g.
 * `render={(p) => <a {...p} href="/settings" />}`; omit `href` on a disabled
 * link so pre-hydration SSR HTML cannot navigate), and the `<button>`'s own
 * attributes and handlers. Glaze adds `label`, `leadingIcon`, `trailingIcon`,
 * `shortcut`, `loading`, and its styling props. `children` is withheld: the
 * button's structure is Glaze's (`docs/ui-sdk-migration/map/button.json`); for
 * free-form content or custom `busyContent`, compose `@ui-sdk/solid/button`
 * with `buttonStyle()` / `button()` from `@celados/glaze/stylex/button`.
 */
export type ButtonProps = Omit<
	ComponentProps<typeof Sdk.Button>,
	keyof ButtonOwn | 'children'
> &
	ButtonOwn

const own = [
	'variant',
	'size',
	'shape',
	'color',
	'highContrast',
	'active',
	'wrap',
	'label',
	'leadingIcon',
	'trailingIcon',
	'shortcut',
	'loading',
	'styles',
] as const

/**
 * Fluid Functionalism Button: centered flex row with optional leading/trailing
 * glyphs, display-only shortcut key caps, loading state, and `render`
 * passthrough for links (`<Button label="Settings" leadingIcon={IconSettings}
 * render={(p) => <a {...p} href="/settings" />} />`). For a trigger owned by
 * another UI SDK primitive (`MenuTrigger`, `PopoverTrigger`, `DialogTrigger`),
 * prefer styling that trigger directly with `button()` / `buttonStyle()` rather
 * than nesting two primitives.
 */
export function Button(props: ButtonProps) {
	const rest = omit(
		props,
		...own,
		'disabled',
		'focusableWhenDisabled',
		'render',
		'class',
		'style',
	)
	const iconOnly = () => props.label === undefined
	const options = (): ButtonStyleOptions => ({
		variant: props.variant,
		size: props.size,
		shape: props.shape,
		color: props.color,
		highContrast: props.highContrast,
		active: props.active,
		wrap: props.wrap,
		iconOnly: iconOnly(),
		leadingIcon: !iconOnly() && props.leadingIcon !== undefined,
		trailingIcon:
			!iconOnly() &&
			(props.trailingIcon !== undefined || props.shortcut !== undefined),
	})
	const parts = () => buttonStyle(options())
	const shortcutCap = () => buttonStyleList(options()).shortcutCap
	const Leading = dynamic(() => props.leadingIcon)
	const Trailing = dynamic(() => props.trailingIcon)
	// UI SDK's button slot always includes `"aria-busy"` (set to `undefined` when
	// idle), and slot attributes win over props passed directly to `<Sdk.Button>`.
	// Injecting external `loading` (and any caller `aria-busy`) through `merge`
	// in `render` keeps `partProps.children` lazy (read once for hydration) and
	// still lets UI SDK's own async `onClick` pending state win.
	const renderButton: NonNullable<ButtonProps['render']> = (
		partProps,
		state,
	) => {
		const merged = merge(partProps, {
			get 'aria-busy'() {
				if (props.loading) return 'true'
				return partProps['aria-busy'] ?? props['aria-busy']
			},
		})
		const custom = props.render
		return custom ? custom(merged, state) : <button {...merged} />
	}
	return (
		<Sdk.Button
			{...rest}
			disabled={props.disabled || props.loading}
			focusableWhenDisabled={
				props.focusableWhenDisabled ?? (props.loading && !props.disabled)
			}
			render={renderButton}
			{...withStyleX(() => parts().root(props.styles), props)}
		>
			<Show when={props.leadingIcon}>
				<Leading aria-hidden="true" {...parts().icon()} />
			</Show>
			<Show when={props.label !== undefined}>
				<span {...parts().label()}>{props.label}</span>
			</Show>
			<Show when={!iconOnly() && props.trailingIcon}>
				<Trailing aria-hidden="true" {...parts().icon()} />
			</Show>
			<Show when={!iconOnly() && props.shortcut}>
				{(keys) => (
					<KeyCaps keys={keys()} aria-hidden="true" capStyles={shortcutCap()} />
				)}
			</Show>
		</Sdk.Button>
	)
}
