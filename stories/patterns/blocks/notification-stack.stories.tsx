import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { NotificationStack } from '../../../patterns/blocks/notification-stack'
import { IconRotateCw } from '../../../src/components/icons'
import { colors } from '../../../src/styles/tokens.stylex'
import { previewStory } from '../../previews/preview-story'

const n = stylex.create({
	preview: {
		display: 'flex',
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		paddingTop: 208,
		paddingBottom: 24,
	},
	retry: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		colorScheme: colors.scheme,
		color: 'light-dark(oklch(76.9% 0.188 70.08),oklch(82.8% 0.189 84.429))',
	},
})

function NotificationStackPreview() {
	return (
		<div {...stylex.props(n.preview)}>
			<NotificationStack
				items={[
					{
						id: 'import-failed',
						title: 'Orders import failed',
						description: '42s · TimeoutError at Step 2',
						trailing: (
							<span {...stylex.props(n.retry)}>
								<IconRotateCw size={14} />2
							</span>
						),
					},
					{
						id: 'sla-breach',
						title: 'SLA breach',
						description: '2m 11s · Data enrichment',
					},
					{
						id: 'sync-fixed',
						title: 'Product sync auto-fixed',
						description: '5m · 404 on GET /products',
					},
				]}
			/>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Notification Stack' } satisfies Meta

export default meta

/** A compact notification pile expands above its anchored footer. */
export const Default = previewStory(() => <NotificationStackPreview />)
