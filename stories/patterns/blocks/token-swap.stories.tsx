import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { MultiChainSwap } from '../../../patterns/blocks/token-swap'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	schedulerStage: { display: 'flex', width: '100%', justifyContent: 'center' },
})

function SwapPreview() {
	return (
		<div {...stylex.attrs(s.schedulerStage)}>
			<MultiChainSwap />
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Token Swap' } satisfies Meta

export default meta

/** A multi-chain swap form with searchable token selection. */
export const Default = previewStory(() => <SwapPreview />)
