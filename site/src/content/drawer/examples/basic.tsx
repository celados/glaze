import {
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerHandle,
	DrawerTitle,
	DrawerTrigger,
} from '@celados/glaze/drawer'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	footer: { display: 'flex', justifyContent: 'flex-end' },
})

export default function DrawerBasic() {
	return (
		<Drawer>
			<DrawerTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Filters
					</button>
				)}
			/>
			<DrawerBackdrop />
			<DrawerContent>
				<DrawerHandle aria-label="Resize" />
				<DrawerTitle>Filters</DrawerTitle>
				<DrawerDescription>Narrow down the results.</DrawerDescription>
				<input aria-label="Keyword" placeholder="Keyword" {...input()} />
				<div {...stylex.attrs(s.footer)}>
					<DrawerClose
						render={(props) => (
							<button {...props} {...button()}>
								Done
							</button>
						)}
					/>
				</div>
			</DrawerContent>
		</Drawer>
	)
}
