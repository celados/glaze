import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import {
	NotFoundGlitch,
	NotFoundMagnetic,
	NotFoundSpotlight,
	NotFoundStacked,
	NotFoundTerminal,
} from '../../../patterns/screens/not-found'
import { previewStory } from '../../previews/preview-story'

const p = stylex.create({
	full: { width: '100%' },
})

function NotFoundStackedPreview() {
	return (
		<div {...stylex.attrs(p.full)}>
			<NotFoundStacked />
		</div>
	)
}
function NotFoundMagneticPreview() {
	return (
		<div {...stylex.attrs(p.full)}>
			<NotFoundMagnetic />
		</div>
	)
}
function NotFoundSpotlightPreview() {
	return (
		<div {...stylex.attrs(p.full)}>
			<NotFoundSpotlight />
		</div>
	)
}
function NotFoundGlitchPreview() {
	return (
		<div {...stylex.attrs(p.full)}>
			<NotFoundGlitch />
		</div>
	)
}
function NotFoundTerminalPreview() {
	return (
		<div {...stylex.attrs(p.full)}>
			<NotFoundTerminal />
		</div>
	)
}

const meta = { title: 'Patterns/Screens/Not Found' } satisfies Meta

export default meta

/** The stacked 404 layout. */
export const Stacked = previewStory(() => <NotFoundStackedPreview />)

/** The magnetic 404 layout. */
export const Magnetic = previewStory(() => <NotFoundMagneticPreview />)

/** The spotlight 404 layout. */
export const Spotlight = previewStory(() => <NotFoundSpotlightPreview />)

/** The glitch 404 layout. */
export const Glitch = previewStory(() => <NotFoundGlitchPreview />)

/** The terminal 404 layout. */
export const Terminal = previewStory(() => <NotFoundTerminalPreview />)
