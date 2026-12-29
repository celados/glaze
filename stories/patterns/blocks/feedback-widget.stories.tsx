import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { onCleanup } from 'solid-js'

import { FeedbackWidget } from '../../../patterns/blocks/feedback-widget'
import { colors } from '../../../src/styles/tokens.stylex'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	feedback: {
		position: 'relative',
		height: 320,
		width: '100%',
		maxWidth: 448,
		overflow: 'hidden',
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
	},
	header: {
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		paddingInline: 20,
		paddingBlock: 12,
	},
	headerBar: {
		height: 10,
		width: 96,
		borderRadius: 9999,
		backgroundColor: `color-mix(in oklch, ${colors.mutedForeground} 20%, transparent)`,
	},
	body: { display: 'flex', flexDirection: 'column', gap: 12, padding: 20 },
	bar: {
		height: 10,
		borderRadius: 9999,
		backgroundColor: `color-mix(in oklch, ${colors.mutedForeground} 15%, transparent)`,
	},
	threeQuarters: { width: '75%' },
	half: { width: '50%' },
	twoThirds: { width: '66.666667%' },
	block: {
		height: 96,
		width: '100%',
		borderRadius: 12,
		backgroundColor: `color-mix(in oklch, ${colors.mutedForeground} 6%, transparent)`,
	},
})

function delay() {
	const timers = new Set<ReturnType<typeof setTimeout>>()
	onCleanup(() => {
		for (const timer of timers) clearTimeout(timer)
	})
	return (ms: number) =>
		new Promise<void>((resolve) => {
			const timer = setTimeout(() => {
				timers.delete(timer)
				resolve()
			}, ms)
			timers.add(timer)
		})
}

function FeedbackWidgetPreview() {
	let attempts = 0
	const wait = delay()
	const submitFeedback = async () => {
		await wait(900)
		if (++attempts === 1) throw new Error('Preview submission failed')
	}
	return (
		<div {...stylex.props(s.feedback)}>
			<div {...stylex.props(s.header)}>
				<div {...stylex.props(s.headerBar)} />
			</div>
			<div {...stylex.props(s.body)}>
				<div {...stylex.props(s.bar, s.threeQuarters)} />
				<div {...stylex.props(s.bar, s.half)} />
				<div {...stylex.props(s.block)} />
				<div {...stylex.props(s.bar, s.twoThirds)} />
			</div>
			<FeedbackWidget onSubmit={submitFeedback} />
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Feedback Widget' } satisfies Meta

export default meta

/** A corner feedback panel with retry, success, and automatic dismissal. */
export const Default = previewStory(() => <FeedbackWidgetPreview />)
