// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §17 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official entries.
import {
	createPopup,
	definePrimitive,
	popupClose,
	popupContent,
	popupState,
	popupTrigger,
} from '@ui-sdk/core'
import { popoverPreset } from '@ui-sdk/core/popover'
import { createParts } from '@ui-sdk/solid/primitive'

const statusPopup = definePrimitive({
	name: 'ov-status',
	options: { defaultOpen: 'boolean' },
	state: (options: { defaultOpen?: boolean }) => popupState(options),
	api: (context) => createPopup(context, { preset: popoverPreset }),
	slots: (slot) => ({
		trigger: popupTrigger(slot),
		content: popupContent(slot),
		close: popupClose(slot),
	}),
})

export const StatusPopup = createParts(statusPopup, {
	trigger: 'button',
	content: 'div',
	close: 'button',
})
