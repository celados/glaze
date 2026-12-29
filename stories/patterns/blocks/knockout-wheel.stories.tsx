import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { KnockoutWheel } from '../../../patterns/blocks/knockout-wheel'
import { ROUNDS as wheelRounds } from '../../../patterns/blocks/knockout-wheel/demo-data'
import { previewStory } from '../../previews/preview-story'

const p = stylex.create({
	fixtures: { width: '100%', paddingBlock: 32 },
})

function KnockoutWheelPreview() {
	return (
		<div {...stylex.attrs(p.fixtures)}>
			<KnockoutWheel rounds={wheelRounds} />
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Knockout Wheel' } satisfies Meta

export default meta

/** A radial knockout wheel of rounds and matches. */
export const Default = previewStory(() => <KnockoutWheelPreview />)
