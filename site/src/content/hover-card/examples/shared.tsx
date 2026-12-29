import {
	createHoverCardController,
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@celados/glaze/hover-card'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	link: { color: colors.foreground, fontVariationSettings: font.semibold },
	profile: { display: 'flex', flexDirection: 'column', gap: 4, width: 240 },
	name: { margin: 0, fontVariationSettings: font.semibold },
	bio: { margin: 0, color: colors.mutedForeground },
})

type Person = { handle: string; name: string; bio: string }
const people: Person[] = [
	{
		handle: 'hollis',
		name: 'Hollis Grant',
		bio: 'Design engineer on the payments team.',
	},
	{
		handle: 'ines',
		name: 'Inès Moreau',
		bio: 'Writes about forms and motion.',
	},
	{ handle: 'kai', name: 'Kai Okafor', bio: 'Keeps the build fast.' },
]

export default function HoverCardShared() {
	const card = createHoverCardController<Person>()
	return (
		<>
			<For each={people}>
				{(person) => (
					<HoverCardTrigger
						controller={card}
						payload={person}
						href={`#${person.handle}`}
						{...stylex.attrs(s.link)}
					>
						@{person.handle}
					</HoverCardTrigger>
				)}
			</For>
			<HoverCard controller={card}>
				<HoverCardContent<Person>>
					{(state) => (
						<div {...stylex.attrs(s.profile)}>
							<p {...stylex.attrs(s.name)}>{state.payload?.name}</p>
							<p {...stylex.attrs(s.bio)}>{state.payload?.bio}</p>
						</div>
					)}
				</HoverCardContent>
			</HoverCard>
		</>
	)
}
