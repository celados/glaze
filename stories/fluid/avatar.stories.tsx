import type { Meta } from 'storybook-solidjs-vite'

import {
	AvatarFallback,
	AvatarGroup,
	AvatarInteractive,
	AvatarRecovery,
	AvatarSizes,
	AvatarToned,
} from './avatar-cases'
import { AvatarComposed } from './avatar-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Avatar states with Glaze's look
// (stories/fluid/avatar-cases.tsx).
const meta = { title: 'Fluid/Avatar' } satisfies Meta

export default meta

/** `sm`, `md` and `lg`, with a picture and with initials. */
export const Sizes = reviewStory(() => <AvatarSizes />, {
	case: 'avatar-sizes',
})
/** No picture, a failed picture, custom initials. */
export const Fallback = reviewStory(() => <AvatarFallback />, {
	case: 'avatar-fallback',
})
/** A failed picture recovers with a new source. */
export const Recovery = reviewStory(() => <AvatarRecovery />, {
	case: 'avatar-recovery',
})
/** Overlapping avatars and a count. */
export const Group = reviewStory(() => <AvatarGroup />, {
	case: 'avatar-group',
})
/** Tinted initials tiles. */
export const Toned = reviewStory(() => <AvatarToned />, {
	case: 'avatar-toned',
})
/** Rendered as a button. */
export const Interactive = reviewStory(() => <AvatarInteractive />, {
	case: 'avatar-interactive',
})
/**
 * Composed from the layers: avatars from `primitives/avatar` and
 * `stylex/avatar` only, beside the pre-bound ones.
 */
export const ComposedFromTheLayers = reviewStory(() => <AvatarComposed />, {
	case: 'avatar-composed',
	name: 'Composed from the layers',
})
