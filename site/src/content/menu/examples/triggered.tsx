import {
	IconClock,
	IconLock,
	IconSquareLibrary,
	IconStar,
	IconUsers,
} from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, For } from 'solid-js'

const items = [
	{ label: 'Teamspaces', icon: IconSquareLibrary },
	{ label: 'Recents', icon: IconClock },
	{ label: 'Favorites', icon: IconStar },
	{ label: 'Shared', icon: IconUsers },
	{ label: 'Private', icon: IconLock },
]

export default function MenuTriggered() {
	const [view, setView] = createSignal('Teamspaces')
	return (
		<Menu>
			<MenuTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'ghost' })}>
						Open menu
					</button>
				)}
			/>
			<MenuContent>
				<MenuRadioGroup value={view()} onValueChange={setView}>
					<For each={items}>
						{(item) => (
							<MenuRadioItem
								value={item.label}
								label={item.label}
								icon={item.icon}
							/>
						)}
					</For>
				</MenuRadioGroup>
			</MenuContent>
		</Menu>
	)
}
