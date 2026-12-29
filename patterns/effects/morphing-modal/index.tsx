import type { Element } from 'solid-js'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	Dialog,
	DialogBackdrop,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '@ui-sdk/solid/dialog'
import { createMemo } from 'solid-js'

import { attachMorphPanel } from './motion'
import { modalStyles as s } from './styles'

// One panel that changes shape as its views change: UI SDK's modal Dialog
// with a backdrop, the panel placed at the bottom or the center, and
// ./motion.ts springing its height and blurring views across.

export interface MorphingModalProps {
	open: boolean
	onOpenChange: (open: boolean) => void
	/** Where the panel sits: rising from the bottom edge, or centered. */
	placement: 'bottom' | 'center'
	/** The trigger button's content. */
	trigger: Element
	/** The current view: one element with a distinct `data-view`. */
	children: Element
	/** The dialog's accessible name. Default "Wallet options". */
	title?: string
	/** Renders the dialog into this element instead of the body. */
	container?: HTMLElement
}

export function MorphingModal(props: MorphingModalProps) {
	const placement = createMemo(() => props.placement)
	return (
		<Dialog
			open={props.open}
			onOpenChange={(open) => props.onOpenChange(open)}
			container={props.container}
		>
			<DialogTrigger {...stylex.props(s.launch)}>{props.trigger}</DialogTrigger>
			<DialogBackdrop {...stylex.props(s.backdrop)} />
			<DialogContent
				ref={motion((element) => attachMorphPanel(element, placement()))}
				{...stylex.props(
					s.panel,
					props.placement === 'bottom' ? s.bottom : s.center,
					props.placement === 'center' && s.centerPanel,
				)}
			>
				<DialogTitle {...stylex.props(s.screenReader)}>
					{props.title ?? 'Wallet options'}
				</DialogTitle>
				<div data-modal-inner {...stylex.props(s.inner)}>
					{props.children}
				</div>
			</DialogContent>
		</Dialog>
	)
}
