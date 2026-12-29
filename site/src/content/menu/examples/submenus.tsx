import {
	IconFolder,
	IconLink,
	IconMail,
	IconPencil,
} from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from '@celados/glaze/menu'
import { button } from '@celados/glaze/stylex/button'
import { For } from 'solid-js'

const folders = ['Inbox', 'Design', 'Engineering', 'Marketing', 'Archive']

export default function MenuSubmenus() {
	return (
		<Menu>
			<MenuTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'ghost' })}>
						Q3 report.pdf
					</button>
				)}
			/>
			<MenuContent>
				<MenuSub>
					<MenuSubTrigger label="Move to" icon={IconFolder} />
					<MenuSubContent>
						<For each={folders}>
							{(folder) => <MenuItem value={folder} label={folder} />}
						</For>
					</MenuSubContent>
				</MenuSub>
				<MenuSub>
					<MenuSubTrigger label="Share" icon={IconLink} />
					<MenuSubContent>
						<MenuItem value="copy-link" label="Copy link" icon={IconLink} />
						<MenuItem value="email" label="Email" icon={IconMail} />
					</MenuSubContent>
				</MenuSub>
				<MenuItem value="rename" label="Rename" icon={IconPencil} />
			</MenuContent>
		</Menu>
	)
}
