// Ported from vercel-labs/ui apps/docs/app/sink/tiles/layers.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	createPopup,
	definePrimitive,
	popupArrow,
	popupClose,
	popupContent,
	popupDescription,
	popupState,
	popupTitle,
	popupTrigger,
	type ChangeDetails,
} from '@ui-sdk/core'
import { popoverPreset } from '@ui-sdk/core/popover'
import { createParts } from '@ui-sdk/solid/primitive'

const notePopup = definePrimitive({
	name: 'ly-note',
	options: { defaultOpen: 'boolean', onOpenChange: 'callback' },
	state: (options: {
		defaultOpen?: boolean
		onOpenChange?: (open: boolean, details: ChangeDetails<string>) => void
	}) => popupState(options),
	api: (context) => createPopup(context, { preset: popoverPreset }),
	slots: (slot) => ({
		trigger: popupTrigger(slot),
		content: popupContent(slot),
		title: popupTitle(slot),
		description: popupDescription(slot),
		close: popupClose(slot),
		arrow: popupArrow(slot),
	}),
})

export const NotePopup = createParts(notePopup, {
	trigger: 'button',
	content: 'div',
	title: 'h3',
	description: 'p',
	close: 'button',
	arrow: 'div',
})
