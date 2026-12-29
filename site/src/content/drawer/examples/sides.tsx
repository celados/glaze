import {
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerTitle,
	DrawerTrigger,
} from '@celados/glaze/drawer'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	links: { display: 'flex', flexDirection: 'column', gap: 4 },
	footer: { display: 'flex', justifyContent: 'flex-end' },
})

const sides = ['top', 'right', 'bottom', 'left'] as const

export default function DrawerSides() {
	return (
		<For each={sides}>
			{(side) => (
				<Drawer side={side}>
					<DrawerTrigger
						render={(props) => (
							<button {...props} {...button({ variant: 'secondary' })}>
								{side}
							</button>
						)}
					/>
					<DrawerBackdrop />
					<DrawerContent>
						<DrawerTitle>Navigation</DrawerTitle>
						<nav aria-label="Sections" {...stylex.attrs(s.links)}>
							<a href="#inbox">Inbox</a>
							<a href="#drafts">Drafts</a>
							<a href="#sent">Sent</a>
						</nav>
						<div {...stylex.attrs(s.footer)}>
							<DrawerClose
								render={(props) => (
									<button {...props} {...button({ variant: 'ghost' })}>
										Close
									</button>
								)}
							/>
						</div>
					</DrawerContent>
				</Drawer>
			)}
		</For>
	)
}
