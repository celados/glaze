import {
	createMenuController,
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

type Doc = { id: number; name: string }
const docs: Doc[] = [
	{ id: 1, name: 'Launch plan' },
	{ id: 2, name: 'Budget' },
]

export default function MenuShared() {
	// One menu for every row: each trigger passes its row as the payload.
	const menu = createMenuController<Doc>()
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.attrs(s.row)}>
			<For each={docs}>
				{(doc) => (
					<MenuTrigger
						controller={menu}
						payload={doc}
						render={(props) => (
							<button {...props} {...button({ variant: 'secondary' })}>
								{doc.name}
							</button>
						)}
					/>
				)}
			</For>
			<Menu
				controller={menu}
				onAction={(value) =>
					setPicked(`${value} ${menu.getPayload()?.name ?? ''}`)
				}
			>
				<MenuContent<Doc>>
					<MenuItem value="rename" label="Rename" />
					<MenuItem value="delete" label="Delete" destructive />
				</MenuContent>
			</Menu>
			<p {...stylex.attrs(s.readout)}>Picked: {picked()}</p>
		</div>
	)
}
