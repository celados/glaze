import {
	createDrawerController,
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerTitle,
} from '@celados/glaze/drawer'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	actions: { display: 'flex', flexDirection: 'column', gap: 4 },
	log: {
		flexBasis: '100%',
		textAlign: 'center',
		color: colors.mutedForeground,
	},
})

type Action = 'share' | 'duplicate' | 'delete'
const actions: { value: Action; label: string }[] = [
	{ value: 'share', label: 'Share' },
	{ value: 'duplicate', label: 'Duplicate' },
	{ value: 'delete', label: 'Delete' },
]

export default function DrawerActionSheet() {
	const sheet = createDrawerController<undefined, Action>()
	const [chose, setChose] = createSignal('Nothing chosen yet')
	return (
		<>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={async () => {
					const { returnValue } = await sheet.open()
					setChose(returnValue ? `Chose ${returnValue}` : 'Cancelled')
				}}
			>
				Photo options
			</button>
			<p {...stylex.attrs(s.log)}>{chose()}</p>
			<Drawer controller={sheet}>
				<DrawerBackdrop />
				<DrawerContent>
					<DrawerTitle>Beach.jpg</DrawerTitle>
					<div {...stylex.attrs(s.actions)}>
						<For each={actions}>
							{(action) => (
								<DrawerClose
									value={action.value}
									render={(props) => (
										<button {...props} {...button({ variant: 'ghost' })}>
											{action.label}
										</button>
									)}
								/>
							)}
						</For>
					</div>
				</DrawerContent>
			</Drawer>
		</>
	)
}
