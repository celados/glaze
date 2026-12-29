import type { JSX } from '@solidjs/web'

import {
	Card,
	CardDescription,
	CardGroup,
	CardHeader,
	CardTitle,
} from '@celados/glaze/card'
import { Listbox } from '@celados/glaze/listbox'
import { text } from '@celados/glaze/stylex/text'
import { Tabs, TabsList, TabsTab } from '@celados/glaze/tabs'
import { font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		gap: 32,
		width: '100%',
		maxWidth: 448,
	},
	block: { display: 'flex', flexDirection: 'column', gap: 12 },
	head: { display: 'flex', alignItems: 'baseline', gap: 8 },
	axis: { fontFamily: font.mono, fontVariationSettings: font.semibold },
	menu: { width: 224 },
})

const tabs = ['Library', 'Recents', 'Favorites', 'Settings']
const rows = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Trash']
const cards = [
	{ title: 'Inbox', description: 'Everything new lands here.' },
	{ title: 'Drafts', description: 'Unsent, saved as you type.' },
	{ title: 'Sent', description: 'Delivered and archived.' },
	{ title: 'Trash', description: 'Emptied after 30 days.' },
]

function Axis(props: { axis: string; hint: string; children: JSX.Element }) {
	return (
		<div {...stylex.attrs(s.block)}>
			<div {...stylex.attrs(s.head)}>
				<code {...text({ role: 'caption' }, s.axis)}>axis="{props.axis}"</code>
				<span {...text({ role: 'caption', tone: 'muted' })}>{props.hint}</span>
			</div>
			{props.children}
		</div>
	)
}

/** Glaze's own lists already glide, each on the axis that fits its layout. */
export default function FluidHoverAxes() {
	return (
		<div {...stylex.attrs(s.demo)}>
			<Axis axis="x" hint="strips: tabs">
				<Tabs defaultValue="Library">
					<TabsList aria-label="Folders">
						<For each={tabs}>
							{(tab) => <TabsTab value={tab} label={tab} />}
						</For>
					</TabsList>
				</Tabs>
			</Axis>
			<Axis axis="y" hint="lists: menus, tables, radios">
				<div {...stylex.attrs(s.menu)}>
					<Listbox aria-label="Folders" items={rows} />
				</div>
			</Axis>
			<Axis axis="xy" hint="grids: card groups">
				<CardGroup columns={2} border="outlined" separated>
					<For each={cards}>
						{(card) => (
							// A card only joins the highlight when it can be clicked.
							<Card onClick={() => {}} label={card.title}>
								<CardHeader>
									<CardTitle>{card.title}</CardTitle>
									<CardDescription>{card.description}</CardDescription>
								</CardHeader>
							</Card>
						)}
					</For>
				</CardGroup>
			</Axis>
		</div>
	)
}
