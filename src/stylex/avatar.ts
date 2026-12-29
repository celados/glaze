import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { StyleArg, StyleProps } from './compose'

import { avatarStyles as s } from '../styles/avatar.stylex'
import { colorStyles, isTinted } from '../styles/color'
import { toSolid } from './compose'

// `@celados/glaze/stylex/avatar`: the Avatar look, one function per part. The
// raw styles are src/styles/avatar.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div {...group()}>                       optional: a row of overlapping avatars
//     <Avatar {...root()}>                   UI SDK's root, `data-slot="avatar"`;
//                                            `stacked: true` inside a group
//       <AvatarImage {...image()} src alt /> UI SDK keeps it hidden until it loads
//       <AvatarFallback {...fallback()}>     mounted while no image is loaded
//         <span aria-hidden="true">AL</span>
//         <span {...name()}>Ada</span>     the visually hidden name
//       </AvatarFallback>
//     </Avatar>
//   </div>
//
// - No part reads a state attribute: UI SDK hides the image itself and mounts
//   the fallback only while no image is loaded. Keep UI SDK's inline styles on
//   the image.
// - `color` tints the initials tile (FF Badge's tint behind ink initials).

export type AvatarSize = 'sm' | 'md' | 'lg'

export type AvatarStyleOptions = {
	/**
	 * The initials tile's accent: a status, or an imported brand bundle (see
	 * `Color`). The tile takes FF Badge's tint of it behind foreground initials,
	 * contrast-safe in light and dark. Omitted or `'gray'`, FF's muted-ink tile.
	 */
	color?: Color
	/** Radix's high contrast: the tint comes from step 12. */
	highContrast?: boolean
	/**
	 * `sm` is FF's 20px sidebar avatar, `md` the density theme's control height
	 * (36px, 28px compact), `lg` 48px.
	 *
	 * @default 'md'
	 */
	size?: AvatarSize
	/** In a `group`: overlaps the avatar before it, ringed in the page color. */
	stacked?: boolean
}

type AvatarPart = 'root' | 'image' | 'fallback' | 'name' | 'group'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`avatarStyleList(options).root`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function avatarStyleList(
	options: AvatarStyleOptions = {},
): Record<AvatarPart, StyleXStyles[]> {
	return {
		root: [
			s.root,
			s[options.size ?? 'md'],
			...colorStyles(options.color, options.highContrast),
			isTinted(options.color) ? s.toned : null,
			options.stacked ? s.stacked : null,
		] as StyleXStyles[],
		image: [s.image] as StyleXStyles[],
		fallback: [s.fallback] as StyleXStyles[],
		name: [s.name] as StyleXStyles[],
		group: [s.group] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type AvatarPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Avatar look as part functions, one per element of the structure above:
 * `const a = avatarStyle({ size: 'lg', color: 'info' }); <Avatar
 * {...a.root()}><AvatarImage {...a.image()} src alt="Ada" /><AvatarFallback
 * {...a.fallback()}>AL</AvatarFallback></Avatar>`
 */
export function avatarStyle(
	options?: AvatarStyleOptions,
): Record<AvatarPart, AvatarPartStyle> {
	const list = avatarStyleList(options)
	const bound = {} as Record<AvatarPart, AvatarPartStyle>
	for (const part of Object.keys(list) as AvatarPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
