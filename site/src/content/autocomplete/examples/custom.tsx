import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import { IconFile } from '@celados/glaze/icons'
import { autocompleteStyle } from '@celados/glaze/stylex/autocomplete'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	AutocompleteItem,
	AutocompleteItemIcon,
	AutocompleteItemText,
} from '@ui-sdk/solid/autocomplete'
import { For } from 'solid-js'

const s = stylex.create({
	column: { width: '100%', maxWidth: 320 },
	group: {
		marginInlineStart: 'auto',
		paddingInlineStart: 12,
		color: colors.mutedForeground,
	},
})

// Each page and the group it lists under.
const pages: [label: string, group: string][] = [
	['Button', 'Actions'],
	['Dropdown', 'Menus'],
	['Context menu', 'Menus'],
	['Command menu', 'Menus'],
	['Dialog', 'Overlays'],
	['Tooltip', 'Overlays'],
	['Input', 'Fields'],
	['Combobox', 'Fields'],
	['Select', 'Fields'],
	['Table', 'Data'],
	['Data table', 'Data'],
]

const groups = new Map(pages)

const look = autocompleteStyle()

export default function AutocompleteCustom() {
	return (
		<div {...stylex.props(s.column)}>
			<Autocomplete items={pages.map(([label]) => label)} defaultValue="menu">
				<AutocompleteInput
					placeholder="Jump to a page…"
					aria-label="Page"
					clearable
				/>
				<AutocompleteContent emptyText="No page matches.">
					{(state) => (
						<For each={state.items as string[]}>
							{(label) => (
								<AutocompleteItem value={label} {...look.item()}>
									<AutocompleteItemIcon {...look.itemIcon()}>
										<IconFile aria-hidden="true" {...look.itemIconGlyph()} />
									</AutocompleteItemIcon>
									<AutocompleteItemText {...look.itemText()}>
										{(text) => (
											<For each={text.segments}>
												{(segment) =>
													segment.match ? (
														<mark {...look.mark()}>{segment.text}</mark>
													) : (
														segment.text
													)
												}
											</For>
										)}
									</AutocompleteItemText>
									<span {...stylex.props(s.group)}>{groups.get(label)}</span>
								</AutocompleteItem>
							)}
						</For>
					)}
				</AutocompleteContent>
			</Autocomplete>
		</div>
	)
}
