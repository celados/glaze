import { IconRotateCw } from '@celados/glaze/icons'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { NotificationStack } from '~/patterns/blocks/notification-stack'

const s = stylex.create({
	// The pile expands upward from its footer: leave it the room.
	stage: {
		display: 'flex',
		width: '100%',
		justifyContent: 'center',
		paddingTop: 208,
	},
	retry: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		colorScheme: colors.scheme,
		color: 'light-dark(oklch(76.9% 0.188 70.08), oklch(82.8% 0.189 84.429))',
	},
})

export default function NotificationStackBasic() {
	return (
		<div {...stylex.props(s.stage)}>
			<NotificationStack
				items={[
					{
						id: 'import-failed',
						title: 'Orders import failed',
						description: '42s · TimeoutError at Step 2',
						trailing: (
							<span {...stylex.props(s.retry)}>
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
