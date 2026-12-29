import {
	Autocomplete as GlazeAutocomplete,
	AutocompleteContent as GlazeAutocompleteContent,
	AutocompleteInput as GlazeAutocompleteInput,
} from '@celados/glaze/autocomplete'
import { ControlFrame } from '@celados/glaze/primitives/control-frame'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	autocompleteStyle,
	autocompleteStyleList,
} from '@celados/glaze/stylex/autocomplete'
import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteEmpty,
	AutocompleteInput,
	AutocompleteItem,
	AutocompleteItemText,
	AutocompleteList,
} from '@ui-sdk/solid/autocomplete'
import { createSignal, For } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": an Autocomplete from `primitives/autocomplete`,
// `primitives/control-frame`, `stylex/autocomplete` and Glaze's ScrollArea,
// beside the pre-bound one (tests/storybook/autocomplete.spec.ts).

const cities = ['Lisbon', 'London', 'Lyon', 'Madrid']

function ComposedCity() {
	const look = autocompleteStyle()
	const list = autocompleteStyleList()
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	return (
		<Autocomplete>
			<div {...look.field()}>
				<ControlFrame ref={setAnchor} {...look.frame()}>
					<AutocompleteInput
						aria-label="Composed city"
						data-frame-control=""
						{...look.input()}
					/>
				</ControlFrame>
			</div>
			<AutocompleteContent {...look.content()} anchor={anchor()} sideOffset={6}>
				<ScrollArea styles={list.scrollArea}>
					<ScrollAreaViewport styles={list.scrollViewport}>
						<ScrollAreaContent styles={list.scrollContent}>
							<AutocompleteEmpty {...look.empty()}>
								No suggestions.
							</AutocompleteEmpty>
							<AutocompleteList {...look.list()}>
								<For each={cities}>
									{(city) => (
										<AutocompleteItem
											{...look.item()}
											value={city}
											label={city}
										>
											<AutocompleteItemText {...look.itemText()} />
										</AutocompleteItem>
									)}
								</For>
							</AutocompleteList>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</AutocompleteContent>
		</Autocomplete>
	)
}

export function AutocompleteComposedLayers() {
	return (
		<DemoColumn width={360}>
			<ComposedCity />
			<GlazeAutocomplete items={cities}>
				<GlazeAutocompleteInput aria-label="Pre-bound city" />
				<GlazeAutocompleteContent />
			</GlazeAutocomplete>
		</DemoColumn>
	)
}
