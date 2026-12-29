import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { Menubar } from '@celados/glaze/menubar'
import { For } from 'solid-js'

export default function MenubarVertical() {
	return (
		<Menubar aria-label="Mailboxes" orientation="vertical">
			<For each={['Inbox', 'Drafts', 'Archive']}>
				{(mailbox) => (
					<Menu>
						<MenuTrigger>{mailbox}</MenuTrigger>
						<MenuContent>
							<MenuItem value="open" label={`Open ${mailbox}`} />
							<MenuItem value="read" label="Mark all as read" />
						</MenuContent>
					</Menu>
				)}
			</For>
		</Menubar>
	)
}
