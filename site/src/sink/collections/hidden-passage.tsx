import { button } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	bindFindable,
	hiddenAttrs,
	supportsHiddenUntilFound,
} from '@ui-sdk/core'
import { createEffect, createSignal, onSettled } from 'solid-js'

import { text } from './shared'

const s = stylex.create({
	passage: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	text: {
		margin: 0,
		fontSize: typography.fontSize5,
		lineHeight: 1.45,
	},
	hidden: {
		paddingInlineStart: 10,
		borderInlineStartWidth: 2,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: {
			default: colors.border,
			':is([data-found])': brand.accent,
		},
		borderRadius: shape.mark,
		backgroundColor: {
			default: null,
			':is([data-found])': `color-mix(in oklab, ${brand.accent} 10%, transparent)`,
		},
		transitionProperty: 'background-color, border-color',
		transitionDuration: motion.fastDuration,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		flexWrap: 'wrap',
	},
	note: { whiteSpace: 'normal' },
})

/** Find in page opens the hidden passage. */
export default function HiddenPassage() {
	const [shown, setShown] = createSignal(false)
	const [found, setFound] = createSignal(false)
	// The server cannot know; it says what most browsers do.
	const [supported, setSupported] = createSignal(true)
	let passage: HTMLDivElement | undefined
	// bindFindable asks for the current value synchronously, ahead of Solid's
	// flush.
	let shownNow = false

	createEffect(
		() => shown(),
		(value) => {
			shownNow = value
			if (!passage) return
			const { hidden } = hiddenAttrs(value, true)
			if (hidden === undefined) passage.removeAttribute('hidden')
			else passage.setAttribute('hidden', hidden)
		},
	)

	onSettled(() => {
		setSupported(supportsHiddenUntilFound())
		if (!passage) return
		return bindFindable(passage, {
			shown: () => shownNow,
			findable: () => true,
			reveal: () => {
				shownNow = true
				setFound(true)
				setShown(true)
			},
		})
	})

	return (
		<div {...stylex.props(s.passage)}>
			<span {...stylex.props(text.label)}>
				Chapter 7 · The Lamplighter’s Ledger
			</span>
			<p {...stylex.props(s.text)}>
				Every evening Maren climbed the ninety steps and lit the lamp by hand.
			</p>
			<div
				ref={(el: HTMLDivElement) => {
					passage = el
				}}
				hidden="until-found"
				data-found={found() ? '' : undefined}
				{...stylex.props(s.hidden)}
			>
				<p {...stylex.props(s.text)}>
					Under the logbook she found a brass key, cold as river stone, and a
					second ledger in her mother’s hand.
				</p>
			</div>
			<div {...stylex.props(s.foot)}>
				<button
					type="button"
					aria-expanded={shown() ? 'true' : 'false'}
					onClick={() => {
						setFound(false)
						setShown((value) => !value)
					}}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					{shown() ? 'Hide passage' : 'Show passage'}
				</button>
				<span {...stylex.props(text.sub, s.note)}>
					{found()
						? 'Opened by find in page.'
						: supported()
							? 'Or find “brass key” on this page.'
							: 'Find in page can’t open it here.'}
				</span>
			</div>
		</div>
	)
}
