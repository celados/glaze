import { button } from '@celados/glaze/stylex/button'
import { skeleton } from '@celados/glaze/stylex/skeleton'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 16,
		width: 280,
		maxWidth: '100%',
	},
	profile: { display: 'flex', alignItems: 'center', gap: 12, height: 40 },
	avatar: { width: 40 },
	lines: { display: 'flex', flexDirection: 'column', gap: 8 },
	name: { height: 12, width: 120 },
	role: { height: 10, width: 80 },
	photo: {
		width: 40,
		height: 40,
		borderRadius: '50%',
		backgroundColor: colors.muted,
	},
	text: { margin: 0 },
	strong: { fontVariationSettings: font.semibold },
	muted: { color: colors.mutedForeground },
})

export default function SkeletonSwap() {
	const [loaded, setLoaded] = createSignal(false)
	return (
		<div {...stylex.props(s.column)}>
			<div
				aria-busy={loaded() ? undefined : 'true'}
				{...stylex.props(s.profile)}
			>
				<Show
					when={loaded()}
					fallback={
						<>
							<span
								aria-hidden="true"
								{...skeleton({ shape: 'circle' }, s.avatar)}
							/>
							<div {...stylex.props(s.lines)}>
								<span
									aria-hidden="true"
									{...skeleton({ shape: 'line' }, s.name)}
								/>
								<span
									aria-hidden="true"
									{...skeleton({ shape: 'line' }, s.role)}
								/>
							</div>
						</>
					}
				>
					<span {...stylex.props(s.photo)} />
					<div>
						<p {...stylex.props(s.text, s.strong)}>Inès Moreau</p>
						<p {...stylex.props(s.text, s.muted)}>Design lead</p>
					</div>
				</Show>
			</div>
			<button
				type="button"
				{...button({ variant: 'secondary', size: 'compact' })}
				onClick={() => setLoaded(!loaded())}
			>
				{loaded() ? 'Reload' : 'Finish loading'}
			</button>
		</div>
	)
}
