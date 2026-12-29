import { Avatar } from '@celados/glaze/avatar'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@celados/glaze/collapsible'
import {
	colors,
	font,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { initialsOf, text } from './shared'

// A generated portrait: the avatar shows it once loaded, initials until then.
const portrait = (a: string, b: string) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="26" r="11" fill="#fff" fill-opacity=".55"/><rect x="14" y="42" width="36" height="22" rx="11" fill="#fff" fill-opacity=".55"/></svg>`,
	)}`

const credits = [
	{
		name: 'Mira Okafor',
		role: 'Vocals, piano',
		image: portrait('#e0a96d', '#b5523b'),
	},
	{ name: 'Dev Anand', role: 'Producer' },
	{ name: 'June Halloran', role: 'Mixing engineer' },
]

const s = stylex.create({
	card: {
		width: '100%',
		maxWidth: 270,
		padding: 12,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow3,
	},
	head: {
		display: 'grid',
		gridTemplateColumns: 'minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 12,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		marginTop: 12,
		marginBottom: 2,
		paddingTop: 12,
		paddingInline: 0,
		paddingBottom: 0,
		listStyle: 'none',
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	person: {
		display: 'grid',
		gridTemplateColumns: '28px auto minmax(0, 1fr)',
		alignItems: 'center',
		gap: 10,
		fontSize: typography.fontSize4,
		color: colors.cardForeground,
	},
	avatar: { width: 28, height: 28, fontSize: typography.fontSize2 },
	name: { fontVariationSettings: font.semibold },
	role: { justifySelf: 'end' },
})

/** Liner notes fold away; initials stand in. */
export default function Credits() {
	return (
		<Collapsible defaultOpen styles={s.card}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(text.stack)}>
					<span {...stylex.attrs(text.title)}>Paper Lanterns</span>
					<span {...stylex.attrs(text.sub)}>Mira Okafor · 11 songs</span>
				</span>
				<CollapsibleTrigger label="Credits" />
			</div>
			<CollapsiblePanel>
				<ul {...stylex.attrs(s.list)}>
					<For each={credits}>
						{(person) => (
							<li {...stylex.attrs(s.person)}>
								<Avatar
									name={person.name}
									src={person.image}
									initials={initialsOf(person.name)}
									styles={s.avatar}
								/>
								<span {...stylex.attrs(text.ellipsis, s.name)}>
									{person.name}
								</span>
								<span {...stylex.attrs(text.sub, s.role)}>{person.role}</span>
							</li>
						)}
					</For>
				</ul>
			</CollapsiblePanel>
		</Collapsible>
	)
}
