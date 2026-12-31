import type { Meta } from 'storybook-solidjs-vite'

import {
	DrawerController,
	DrawerDefault,
	DrawerNestedOverlays,
	DrawerNoDismiss,
	DrawerScrollable,
	DrawerSides,
	DrawerSnapPoints,
	type Side,
} from './drawer-cases'
import { DrawerComposed } from './drawer-composed'
import { reviewStory } from './review-stage'

// The UI SDK Drawer's documented states with Glaze's look
// (stories/fluid/drawer-cases.tsx; docs/ui-sdk-migration/components/drawer.md).
const meta = { title: 'Fluid/Drawer' } satisfies Meta

export default meta

/** A bottom sheet: grip, title, a field and Done; swipe down to close. */
export const Default = reviewStory(() => <DrawerDefault />, {
	case: 'drawer-default',
})
/** `side`: the edge it comes from. */
export const Sides = reviewStory<{ side: Side }>(
	(args) => <DrawerSides side={args.side} />,
	{
		case: 'drawer-sides',
		args: { side: 'right' },
		argTypes: {
			side: {
				control: 'inline-radio',
				options: ['bottom', 'top', 'left', 'right'],
			},
		},
	},
)
/** `snapPoints={[0.5, 1]}` with a controlled `snapPoint`. */
export const SnapPoints = reviewStory(() => <DrawerSnapPoints />, {
	case: 'drawer-snap-points',
})
/** `dismissible={false}`: refused dismissals are reported. */
export const NoDismiss = reviewStory(() => <DrawerNoDismiss />, {
	case: 'drawer-no-dismiss',
})
/** Long content in a ScrollArea that fills the sheet. */
export const Scrollable = reviewStory<{ side: Side }>(
	(args) => <DrawerScrollable side={args.side} />,
	{
		case: 'drawer-scrollable',
		args: { side: 'bottom' },
		argTypes: {
			side: {
				control: 'inline-radio',
				options: ['bottom', 'top', 'left', 'right'],
			},
		},
	},
)
/** An action sheet: `createDrawerController()` and `open()`'s return value. */
export const Controller = reviewStory(() => <DrawerController />, {
	case: 'drawer-controller',
})
/** A Menu, a Popover and a Select inside the sheet. */
export const NestedOverlays = reviewStory(() => <DrawerNestedOverlays />, {
	case: 'drawer-nested-overlays',
})
/**
 * Composed from the layers: a drawer from `primitives/drawer` and
 * `stylex/drawer` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <DrawerComposed />, {
	case: 'drawer-composed',
	name: 'Composed from the layers',
})
