import { resizableStyles as s } from '../styles/resizable.stylex'
import { bindStyleList } from './compose'

/** The ordered styles of the root, panel, handle, and the grip inside the handle. */
export function resizableStyleList() {
	return {
		root: [s.root],
		panel: [s.panel],
		handle: [s.handle],
		grip: [s.grip],
	}
}

/**
 * Style functions for UI SDK's Resizable parts. Put the decorative grip inside
 * ResizableHandle so it follows the handle's orientation, hover, drag and focus.
 */
export const resizableStyle = () => bindStyleList(resizableStyleList())
