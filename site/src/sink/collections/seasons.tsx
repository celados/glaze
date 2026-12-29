import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
} from '@celados/glaze/accordion'
import { IconChevronRight } from '@celados/glaze/icons'
import { accordionStyle } from '@celados/glaze/stylex/accordion'
import { typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { AccordionTrigger } from '@ui-sdk/solid/accordion'
import { For } from 'solid-js'

import { text } from './shared'

const seasons = [
	{
		value: 's3',
		label: 'Season 3',
		meta: '2026 · 8 episodes',
		episodes: [
			['Night Market Recipes', '38 min'],
			['The Ferry Strike', '44 min'],
		],
	},
	{
		value: 's2',
		label: 'Season 2',
		meta: '2025 · 10 episodes',
		episodes: [
			['Ice Road Choir', '51 min'],
			['Shortwave Hobbyists', '36 min'],
		],
	},
	{
		value: 's1',
		label: 'Season 1',
		meta: '2024 · 6 episodes',
		episodes: [
			['Pilot: Slack Water', '29 min'],
			['The Eel Fishers', '42 min'],
		],
	},
]

const s = stylex.create({
	seasons: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	heading: { paddingInline: 4 },
	label: { flex: 'none' },
	meta: { flex: 1, textAlign: 'end' },
	episodes: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		margin: 0,
		padding: 0,
		listStyle: 'none',
		fontSize: typography.fontSize4,
	},
	episode: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
	},
})

/** One season open at a time. */
export default function Seasons() {
	const look = accordionStyle()
	return (
		<div {...stylex.props(s.seasons)}>
			<span {...stylex.props(text.label, s.heading)}>Low Tide Radio</span>
			<Accordion defaultValue={['s3']}>
				<For each={seasons}>
					{(season) => (
						<AccordionItem value={season.value}>
							<AccordionHeader>
								<AccordionTrigger {...look.trigger()}>
									<span {...look.label(s.label)}>
										<span aria-hidden="true" {...look.labelReserve()}>
											{season.label}
										</span>
										<span {...look.labelText()}>{season.label}</span>
									</span>
									<span {...stylex.props(text.sub, s.meta)}>{season.meta}</span>
									<span aria-hidden="true" {...look.chevron()}>
										<IconChevronRight {...look.glyph()} />
									</span>
								</AccordionTrigger>
							</AccordionHeader>
							<AccordionPanel>
								<ul {...stylex.props(s.episodes)}>
									<For each={season.episodes}>
										{([title, length]) => (
											<li {...stylex.props(s.episode)}>
												<span {...stylex.props(text.ellipsis)}>{title}</span>
												<span {...stylex.props(text.mono)}>{length}</span>
											</li>
										)}
									</For>
								</ul>
							</AccordionPanel>
						</AccordionItem>
					)}
				</For>
			</Accordion>
		</div>
	)
}
