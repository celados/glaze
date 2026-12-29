import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { KnockoutBracket } from '../../../patterns/blocks/knockout-bracket'
import {
	ROUNDS as bracketRounds,
	THIRD_PLACE,
} from '../../../patterns/blocks/knockout-bracket/demo-data'
import { previewStory } from '../../previews/preview-story'

const p = stylex.create({
	fixtures: { width: '100%', paddingBlock: 32 },
})

function KnockoutBracketPreview() {
	return (
		<div {...stylex.attrs(p.fixtures)}>
			<KnockoutBracket rounds={bracketRounds} thirdPlace={THIRD_PLACE} />
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Knockout Bracket' } satisfies Meta

export default meta

/** A knockout bracket with a third-place match. */
export const Default = previewStory(() => <KnockoutBracketPreview />)
