import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { WalletCard } from '../../../patterns/blocks/wallet-card'
import { button } from '../../../src/stylex/button'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	walletStage: {
		display: 'flex',
		width: '100%',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		padding: 24,
	},
})

function WalletCardPreview() {
	const [balance, setBalance] = createSignal(12480.32)
	return (
		<div {...stylex.props(s.walletStage)}>
			<WalletCard
				accounts={[
					{
						id: 'main',
						name: 'Main Wallet',
						address: '0x8f3Cb1a29e4D7c6F1B2a3E9d0C4b5A6f7D8e9C0b',
					},
					{
						id: 'trading',
						name: 'Trading',
						address: '0x1a2B3c4D5e6F7a8B9c0D1e2F3a4B5c6D7e8F9a0B',
					},
					{
						id: 'cold',
						name: 'Cold Storage',
						address: '0x9F8e7D6c5B4a3E2d1C0b9A8f7E6d5C4b3A2e1F0d',
					},
				]}
				balance={balance()}
				defaultChange={124.5}
				searchRecent={[
					'vitalik.eth',
					'0xA0b8…6EB4',
					'Uniswap',
					'Send to Trading',
				]}
				hasNotifications
			/>
			<button
				type="button"
				onClick={() =>
					setBalance(
						(current) =>
							current +
							(Math.random() > 0.5 ? 1 : -1) * (50 + Math.random() * 400),
					)
				}
				{...button({ variant: 'ghost', size: 'compact' })}
			>
				Simulate balance change
			</button>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Wallet Card' } satisfies Meta

export default meta

/** An account overview with search, balance visibility and actions. */
export const Default = previewStory(() => <WalletCardPreview />)
