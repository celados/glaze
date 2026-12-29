import * as Sdk from '@ui-sdk/solid/avatar'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { AvatarStyleOptions } from '../stylex/avatar'
import type { StyleArg } from '../stylex/compose'

import { avatarStyle } from '../stylex/avatar'
import { withStyleX } from '../stylex/compose'

// Avatar on UI SDK (docs/ui-sdk-migration/components/avatar.md). UI SDK owns
// the image's loading state: a real `<img>` in the server HTML, hidden until
// it loads, and the fallback while no image is loaded or after a failure.
// Glaze draws FF's round avatar and its initials tile, and names the person in
// both states. Built from public layers only: `primitives/avatar` and
// `stylex/avatar`.

type AvatarOwn = {
	/**
	 * The person's or team's name: the image's `alt`, and hidden text beside the
	 * initials.
	 */
	name: string
	/**
	 * The picture. Omitted, or while it loads or after it fails, the initials
	 * show.
	 */
	src?: string
	/**
	 * The initials tile's text; omitted, the first letters of the first two words
	 * of `name`.
	 */
	initials?: string
	/** `sm` 20px, `md` the control height (default), `lg` 48px. */
	size?: AvatarStyleOptions['size']
	/**
	 * The initials tile's accent: a status or an imported brand bundle. Omitted
	 * or `'gray'`, FF's muted-ink tile. See `Color`.
	 */
	color?: AvatarStyleOptions['color']
	/** Radix's high contrast: the tint comes from step 12. */
	highContrast?: boolean
	/** In a row of overlapping avatars (`avatarStyle().group()` around them). */
	stacked?: boolean
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Avatar` props verbatim (docs: `@ui-sdk/solid`
 * `components/avatar.md`): `onLoadingStatusChange(status, details)`, `render`
 * (a `<button>` for an avatar that acts), `fallbackDelay` (milliseconds before
 * the initials show, which Glaze passes to the fallback's `delay`) and the
 * `<span>`'s own attributes. Glaze adds the person's data and the look.
 * `children` is withheld: Glaze renders the image and the fallback; other image
 * attributes (`srcset`, `loading`) use @ui-sdk/solid/avatar directly.
 */
export type AvatarProps = Omit<
	ComponentProps<typeof Sdk.Avatar>,
	keyof AvatarOwn | 'children'
> &
	AvatarOwn

const own = [
	'name',
	'src',
	'initials',
	'size',
	'color',
	'highContrast',
	'stacked',
	'styles',
] as const

const initialsOf = (name: string) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0]!.toUpperCase())
		.join('')

/**
 * A person or team on UI SDK's Avatar: the picture once it loads, initials
 * until then or if it fails. The name is the image's `alt` and hidden text in
 * the fallback, so assistive technology reads it in either state.
 */
export function Avatar(props: AvatarProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const a = () =>
		avatarStyle({
			size: props.size,
			color: props.color,
			highContrast: props.highContrast,
			stacked: props.stacked,
		})
	return (
		<Sdk.Avatar {...rest} {...withStyleX(() => a().root(props.styles), props)}>
			<Show when={props.src}>
				{(src) => (
					<Sdk.AvatarImage src={src()} alt={props.name} {...a().image()} />
				)}
			</Show>
			<Sdk.AvatarFallback delay={props.fallbackDelay} {...a().fallback()}>
				<span aria-hidden="true">
					{props.initials ?? initialsOf(props.name)}
				</span>
				<span {...a().name()}>{props.name}</span>
			</Sdk.AvatarFallback>
		</Sdk.Avatar>
	)
}

export type {
	AvatarLoadingStatus,
	AvatarLoadingStatusChangeReason,
	AvatarState,
} from '@ui-sdk/solid/avatar'
