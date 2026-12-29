import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	TokenInputControllerCase,
	TokenInputDefault,
	TokenInputLocked,
	TokenInputSelectFirst,
} from './token-input-cases'
import { TokenInputComposedLayers } from './token-input-composed'

// TokenInput on UI SDK (docs/ui-sdk-migration/components/token-input.md).
const meta = { title: 'Fluid/Token input' } satisfies Meta

export default meta

/** Text with tokens; `@` suggests people. */
export const Default = reviewStory(() => <TokenInputDefault />, {
	case: 'token-input-default',
})
/** Empty: the placeholder. */
export const Empty = reviewStory(() => <TokenInputDefault empty />, {
	case: 'token-input-empty',
})
/** `tokenDeletion="select"`. */
export const SelectBeforeDelete = reviewStory(() => <TokenInputSelectFirst />, {
	case: 'token-input-select',
})
/** `readOnly` and `disabled`. */
export const ReadOnlyAndDisabled = reviewStory(() => <TokenInputLocked />, {
	case: 'token-input-locked',
})
/** In a Field, with a controller. */
export const Controller = reviewStory(() => <TokenInputControllerCase />, {
	case: 'token-input-controller',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <TokenInputComposedLayers />,
	{
		case: 'token-input-composed-layers',
		name: 'Composed from the layers',
	},
)
