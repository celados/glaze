import * as stylex from '@stylexjs/stylex'

import { avatarVars } from './avatar-vars.stylex'
import { brand, colors, font, size } from './tokens.stylex'

// On UI SDK's Avatar (docs/ui-sdk-migration/dom-contract.md#avatar): the image
// keeps UI SDK's own hidden styles until it loads, and the fallback is mounted
// only while no image is loaded, so no part reads a state attribute.

// Avatar in the Fluid Functionalism look. FF has no avatar component; it draws
// one inline in its sidebar (registry/blocks/sidebar-user-footer.tsx and the
// app-sidebar block, app/docs/sidebar/page.tsx):
//
// - Image: `size-5 rounded-full outline-1 -outline-offset-1 outline-black/10
//   dark:outline-white/10`, the same inset ink edge as FF's file thumbnail and
//   card media.
// - Initials: `rounded-full bg-muted-foreground text-[10px] text-background`
//   (the app-sidebar block's user row).
//
// FF's one size is 20px (a sidebar row's leading slot). `md` is the density
// theme's control height, so an avatar beside a button lines up with it; `sm`
// and `lg` are fixed. FF's 10px initials fill a 20px circle when they are two
// letters (its sidebar row shows one user); the gr8r reference and `md` keep
// initials at 0.4 of the box, so `sm` sets 8px and the larger boxes stay a
// little under half their height.
const full = 'calc(infinity * 1px)'
// Tailwind v4 resolves `outline-black/10` / `outline-white/10` to oklab mixes.
const edge = () => `color-mix(in oklab, ${colors.overlayInk} 10%, transparent)`

export const avatarStyles = stylex.create({
	root: {
		position: 'relative',
		display: 'inline-grid',
		flexShrink: 0,
		placeItems: 'center',
		boxSizing: 'border-box',
		overflow: 'hidden',
		borderRadius: full,
		fontFamily: font.sans,
		lineHeight: 1,
		userSelect: 'none',
		verticalAlign: 'middle',
	},
	sm: { width: 20, height: 20, fontSize: 8 },
	md: {
		width: size.control,
		height: size.control,
		fontSize: `calc(${size.control} / 2.5)`,
	},
	lg: { width: 48, height: 48, fontSize: 18 },
	image: {
		gridArea: '1 / 1',
		display: 'block',
		boxSizing: 'border-box',
		width: '100%',
		height: '100%',
		objectFit: 'cover',
		borderRadius: full,
		outlineStyle: 'solid',
		outlineWidth: 1,
		outlineOffset: -1,
		outlineColor: edge(),
	},
	fallback: {
		gridArea: '1 / 1',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: '100%',
		height: '100%',
		borderRadius: full,
		backgroundColor: stylex.firstThatWorks(
			avatarVars.fill,
			colors.mutedForeground,
		),
		color: stylex.firstThatWorks(avatarVars.ink, colors.background),
	},
	/** The visually hidden name inside the fallback. */
	name: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clip: 'rect(0, 0, 0, 0)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
	/** A row of overlapping avatars. */
	group: { display: 'inline-flex', alignItems: 'center' },
	/** An avatar in a group: overlaps the one before, ringed in the page color. */
	stacked: {
		marginInlineStart: { default: null, ':not(:first-child)': -8 },
		boxShadow: `0 0 0 2px ${colors.background}`,
	},
	// A toned avatar (`color`): FF Badge's tint of the color (`brand.primary`, 15%
	// into the page background) behind foreground initials, contrast-safe in
	// light and dark.
	toned: {
		[avatarVars.fill]: `color-mix(in srgb, ${brand.primary} 15%, ${colors.background})`,
		[avatarVars.ink]: colors.foreground,
	},
})
