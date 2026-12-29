import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	createHoverCardController,
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '../../src/components/hover-card'
import { colors, font } from '../../src/styles/tokens.stylex'
import { Readout } from './input-story'

// Review states of the UI SDK HoverCard
// (docs/ui-sdk-migration/components/hover-card.md). The e2e is
// tests/storybook/hover-card.spec.ts and tests/conformance/hover-card.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
	cross: {
		display: 'grid',
		placeItems: 'center',
		paddingBlock: 160,
		paddingInline: 300,
	},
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
]

function Profile(props: { person: Person }) {
	return (
		<div {...stylex.props(styles.profile)}>
			<p {...stylex.props(styles.name)}>{props.person.name}</p>
			<p {...stylex.props(styles.bio)}>{props.person.bio}</p>
			<a href={`#${props.person.handle}/posts`}>Posts</a>
		</div>
	)
}

function Card(props: {
	person?: Person
	side?: 'top' | 'right' | 'bottom' | 'left'
	defaultOpen?: boolean
	onOpenChange?: (open: boolean, reason: string) => void
}) {
	const person = () => props.person ?? people[0]
	return (
		<HoverCard
			defaultOpen={props.defaultOpen}
			onOpenChange={(open, details) =>
				props.onOpenChange?.(open, details.reason)
			}
		>
			<HoverCardTrigger
				href={`#${person().handle}`}
				{...stylex.props(styles.link)}
			>
				@{person().handle}
			</HoverCardTrigger>
			<HoverCardContent side={props.side}>
				<Profile person={person()} />
			</HoverCardContent>
		</HoverCard>
	)
}

/** A profile preview on a link: hover or focus it and wait. */
export function HoverCardDefault() {
	const [last, setLast] = createSignal('none')
	return (
		<div {...stylex.props(styles.stage)}>
			<span>
				Reviewed by{' '}
				<Card
					onOpenChange={(open, reason) =>
						setLast(`${open ? 'open' : 'closed'} by ${reason}`)
					}
				/>
			</span>
			<a href="#after">After</a>
			<Readout name="last">{last()}</Readout>
		</div>
	)
}

/** `defaultOpen`: rendered open, focus left where it is. */
export function HoverCardOpen() {
	return <Card defaultOpen />
}

export type Side = 'top' | 'right' | 'bottom' | 'left'

/** `side`: the card opens on that side of the link and unfolds from it. */
export function HoverCardSides(props: { side: Side }) {
	return (
		<div {...stylex.props(styles.cross)}>
			<Card side={props.side} />
		</div>
	)
}

/**
 * `createHoverCardController()`: one card for many links, each passing its
 * person as the `payload`.
 */
export function HoverCardController() {
	const card = createHoverCardController<Person>()
	return (
		<div {...stylex.props(styles.stage)}>
			<For each={people}>
				{(person) => (
					<HoverCardTrigger
						controller={card}
						payload={person}
						href={`#${person.handle}`}
						{...stylex.props(styles.link)}
					>
						{person.name}
					</HoverCardTrigger>
				)}
			</For>
			<HoverCard controller={card}>
				<HoverCardContent<Person>>
					{(state) => <p {...stylex.props(styles.bio)}>{state.payload?.bio}</p>}
				</HoverCardContent>
			</HoverCard>
		</div>
	)
}
