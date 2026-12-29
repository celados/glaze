import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { drawerStyle } from '@celados/glaze/stylex/drawer'
import * as stylex from '@stylexjs/stylex'
import {
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerHandle,
	DrawerTitle,
	DrawerTrigger,
} from '@ui-sdk/solid/drawer'

import {
	Drawer as GlazeDrawer,
	DrawerBackdrop as GlazeDrawerBackdrop,
	DrawerClose as GlazeDrawerClose,
	DrawerContent as GlazeDrawerContent,
	DrawerDescription as GlazeDrawerDescription,
	DrawerHandle as GlazeDrawerHandle,
	DrawerTitle as GlazeDrawerTitle,
	DrawerTrigger as GlazeDrawerTrigger,
} from '../../src/components/drawer'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a drawer from the public layers only, UI SDK's
// parts (`primitives/drawer`) and the look (`stylex/drawer`), beside the
// pre-bound one. UI SDK moves the sheet. tests/storybook/drawer.spec.ts checks
// that both behave alike.

const s = stylex.create({
	row: { display: 'flex', gap: size.gap, padding: 16 },
})

function ComposedDrawer() {
	const d = drawerStyle()
	return (
		<Drawer>
			<DrawerTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Composed
					</button>
				)}
			/>
			<DrawerBackdrop {...d.backdrop()} />
			<DrawerContent {...d.content()}>
				<DrawerHandle aria-label="Resize" {...d.handle()} />
				<DrawerTitle {...d.title()}>Composed drawer</DrawerTitle>
				<DrawerDescription {...d.description()}>
					Built from the layers.
				</DrawerDescription>
				<DrawerClose
					render={(close) => (
						<button {...close} {...button({ variant: 'primary' })}>
							Done
						</button>
					)}
				/>
			</DrawerContent>
		</Drawer>
	)
}

function PreBoundDrawer() {
	return (
		<GlazeDrawer>
			<GlazeDrawerTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Pre-bound
					</button>
				)}
			/>
			<GlazeDrawerBackdrop />
			<GlazeDrawerContent>
				<GlazeDrawerHandle aria-label="Resize" />
				<GlazeDrawerTitle>Pre-bound drawer</GlazeDrawerTitle>
				<GlazeDrawerDescription>Built from the layers.</GlazeDrawerDescription>
				<GlazeDrawerClose
					render={(close) => (
						<button {...close} {...button({ variant: 'primary' })}>
							Done
						</button>
					)}
				/>
			</GlazeDrawerContent>
		</GlazeDrawer>
	)
}

export function DrawerComposed() {
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<ComposedDrawer />
			<PreBoundDrawer />
		</div>
	)
}
