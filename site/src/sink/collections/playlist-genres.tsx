import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import { Field, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Cover, text } from './shared'

const genres = [
	{ value: 'dream-pop', label: 'Dream pop' },
	{ value: 'post-rock', label: 'Post-rock' },
	{ value: 'shoegaze', label: 'Shoegaze' },
	{ value: 'ambient', label: 'Ambient' },
	{ value: 'jazz-fusion', label: 'Jazz fusion' },
	{ value: 'krautrock', label: 'Krautrock' },
	{ value: 'bossa-nova', label: 'Bossa nova' },
	{ value: 'neo-soul', label: 'Neo-soul' },
	{ value: 'chamber-pop', label: 'Chamber pop' },
	{ value: 'synthwave', label: 'Synthwave' },
	{ value: 'folk', label: 'Folk' },
]

const s = stylex.create({
	genres: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	head: { display: 'flex', alignItems: 'center', gap: 12 },
})

/** Each genre you pick becomes a chip. */
export default function PlaylistGenres() {
	const [picked, setPicked] = createSignal<string[]>(['dream-pop', 'post-rock'])
	return (
		<div {...stylex.props(s.genres)}>
			<div {...stylex.props(s.head)}>
				<Cover hue={265} size={36} />
				<span {...stylex.props(text.stack)}>
					<span {...stylex.props(text.title)}>Night Bus Mix</span>
					<span {...stylex.props(text.sub)}>
						{picked().length
							? `About ${picked().length * 37 + 12} songs match`
							: 'Add a genre to fill it'}
					</span>
				</span>
			</div>
			<Field>
				<FieldLabel>Genres</FieldLabel>
				<Combobox
					multiple
					items={genres}
					value={picked()}
					onValueChange={(value) => setPicked(value ?? [])}
				>
					<ComboboxInput
						placeholder={picked().length ? 'Add more' : 'Add a genre'}
					/>
					<ComboboxContent emptyText="No genre by that name." />
				</Combobox>
			</Field>
		</div>
	)
}
