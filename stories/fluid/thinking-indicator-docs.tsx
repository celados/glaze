import * as stylex from '@stylexjs/stylex'

import { ThinkingIndicator } from '../../src/components/thinking-indicator'
import { colors, font, shape, size } from '../../src/styles/tokens.stylex'
import {
	thinkingIndicatorDocsDefaults,
	type ThinkingIndicatorDocsArgs,
} from '../../verification/fluid/docs-data/thinking-indicator'

// FF's ThinkingIndicator docs page (app/docs/thinking-indicator/page.tsx) has one
// section, "Basic": the component with its defaults. "Playground" drives its
// two props (the reference cases are
// the removed FF reference app's docs/thinking-indicator.tsx). The examples below
// it have no FF counterpart: the same primitive as general loading text.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
	row: { display: 'flex', alignItems: 'center', gap: 24 },
	panel: {
		boxSizing: 'border-box',
		width: 360,
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 16,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		fontFamily: font.sans,
		fontSize: size.body,
		color: colors.foreground,
	},
	heading: { margin: 0, fontSize: size.subtitle, fontWeight: 600 },
	line: { height: 12, borderRadius: 6, backgroundColor: colors.muted },
	flush: { paddingBlock: 0, paddingInline: 0 },
})

export const thinkingIndicatorPlaygroundArgs: ThinkingIndicatorDocsArgs = {
	...thinkingIndicatorDocsDefaults,
}

export const thinkingIndicatorPlaygroundArgTypes = {
	showIcon: { control: 'boolean' },
	size: {
		control: 'select',
		options: ['auto', 'default', 'compact'],
		description: 'auto follows the toolbar size, as FF does until picked.',
	},
} as const

/** "Playground". */
export function ThinkingIndicatorPlayground(props: ThinkingIndicatorDocsArgs) {
	return (
		<ThinkingIndicator
			showIcon={props.showIcon}
			size={props.size === 'auto' ? undefined : props.size}
		/>
	)
}

/** "Basic". */
export function ThinkingIndicatorBasicExample() {
	return <ThinkingIndicator />
}

/** Glaze: both density steps pinned side by side. */
export function ThinkingIndicatorSizesExample() {
	return (
		<div {...stylex.props(s.row)}>
			<ThinkingIndicator size="default" />
			<ThinkingIndicator size="compact" />
		</div>
	)
}

/** Glaze: a page that is still fetching, with its own words and pace. */
export function ThinkingIndicatorPageLoadingExample() {
	return (
		<section aria-label="Revenue" {...stylex.props(s.panel)}>
			<h3 {...stylex.props(s.heading)}>Revenue</h3>
			<ThinkingIndicator
				words={['Loading the dashboard', 'Fetching metrics', 'Almost there']}
				interval={2400}
				styles={s.flush}
			/>
			<div {...stylex.props(s.line)} style={{ width: '90%' }} />
			<div {...stylex.props(s.line)} style={{ width: '70%' }} />
			<div {...stylex.props(s.line)} style={{ width: '80%' }} />
		</section>
	)
}

/** Glaze: one fixed word, text only, announced as written. */
export function ThinkingIndicatorStaticLabelExample() {
	return (
		<div {...stylex.props(s.column)}>
			<ThinkingIndicator words={['Saving changes']} />
			<ThinkingIndicator
				words={['Reviewing your direction']}
				showIcon={false}
			/>
		</div>
	)
}
