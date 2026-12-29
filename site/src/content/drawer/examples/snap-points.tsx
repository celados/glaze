import {
	Drawer,
	DrawerBackdrop,
	DrawerContent,
	DrawerDescription,
	DrawerHandle,
	DrawerTitle,
	DrawerTrigger,
	type SnapPoint,
} from '@celados/glaze/drawer'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	// The largest snap point cannot outgrow the sheet: give it the height.
	tall: { height: 'calc(100dvh - 48px)' },
	log: {
		flexBasis: '100%',
		textAlign: 'center',
		color: colors.mutedForeground,
	},
})

export default function DrawerSnapPoints() {
	const [point, setPoint] = createSignal<SnapPoint>(0.5)
	return (
		<>
			<Drawer
				snapPoints={[0.5, 1]}
				snapPoint={point()}
				onSnapPointChange={(next) => setPoint(next)}
			>
				<DrawerTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							Order details
						</button>
					)}
				/>
				<DrawerBackdrop />
				<DrawerContent styles={s.tall}>
					<DrawerHandle aria-label="Resize" />
					<DrawerTitle>Order details</DrawerTitle>
					<DrawerDescription>
						Drag the handle up for the full list, or press it.
					</DrawerDescription>
				</DrawerContent>
			</Drawer>
			<p {...stylex.attrs(s.log)}>Snap point: {String(point())}</p>
		</>
	)
}
