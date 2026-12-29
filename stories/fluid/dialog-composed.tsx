import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { dialogStyle, dialogStyleList } from '@celados/glaze/stylex/dialog'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@ui-sdk/solid/dialog'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'
import { createUniqueId } from 'solid-js'

import {
	Dialog as GlazeDialog,
	DialogBackdrop as GlazeDialogBackdrop,
	DialogClose as GlazeDialogClose,
	DialogContent as GlazeDialogContent,
	DialogDescription as GlazeDialogDescription,
	DialogTitle as GlazeDialogTitle,
	DialogTrigger as GlazeDialogTrigger,
} from '../../src/components/dialog'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a dialog built the way an app builds its own,
// from the public layers only: UI SDK's parts (`primitives/dialog`,
// `primitives/scroll-area`) and the look (`stylex/dialog` composed with
// `stylex/scroll-area` on the body's scrolling parts, `stylex/button` for the
// answers), through the package subpaths. The enter and exit are CSS on UI
// SDK's presence attributes. The pre-bound `Dialog` sits beside it;
// tests/storybook/dialog.spec.ts checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', gap: size.gap, padding: 16 },
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

function ComposedDialog(props: { name: string }) {
	const d = dialogStyle()
	const body = dialogStyleList()
	const sa = scrollAreaStyle()
	const title = createUniqueId()
	return (
		<Dialog>
			<DialogTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						{props.name}
					</button>
				)}
			/>
			<DialogBackdrop {...d.backdrop()} />
			<DialogContent {...d.content()}>
				<ScrollArea {...sa.root(body.scroll)}>
					<ScrollAreaViewport
						{...sa.viewport(body.viewport)}
						role="region"
						aria-labelledby={title}
					>
						<ScrollAreaContent {...sa.content(body.body)}>
							<DialogTitle id={title} {...d.title()}>
								{props.name} dialog
							</DialogTitle>
							<DialogDescription {...d.description()}>
								Built from the layers.
							</DialogDescription>
							<div {...toSolid(stylex.props(s.actions))}>
								<DialogClose
									render={(close) => (
										<button {...close} {...button({ variant: 'primary' })}>
											Done
										</button>
									)}
								/>
							</div>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar {...sa.scrollbar()}>
						<ScrollAreaThumb {...sa.thumb()} />
					</ScrollAreaScrollbar>
				</ScrollArea>
			</DialogContent>
		</Dialog>
	)
}

function PreBoundDialog(props: { name: string }) {
	return (
		<GlazeDialog>
			<GlazeDialogTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						{props.name}
					</button>
				)}
			/>
			<GlazeDialogBackdrop />
			<GlazeDialogContent>
				<GlazeDialogTitle>{props.name} dialog</GlazeDialogTitle>
				<GlazeDialogDescription>Built from the layers.</GlazeDialogDescription>
				<div {...toSolid(stylex.props(s.actions))}>
					<GlazeDialogClose
						render={(close) => (
							<button {...close} {...button({ variant: 'primary' })}>
								Done
							</button>
						)}
					/>
				</div>
			</GlazeDialogContent>
		</GlazeDialog>
	)
}

export function DialogComposed() {
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<ComposedDialog name="Composed" />
			<PreBoundDialog name="Pre-bound" />
		</div>
	)
}
