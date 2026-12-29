import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Badge } from '../../src/components/badge'
import { colors, motion, shape, spacing } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { surface } from '../../src/stylex/surface'
import { text } from '../../src/stylex/text'
import { Page, Pair } from './pair'

const canHover = '@media (hover: hover) and (pointer: fine)'

// System / Color: skills/glaze/references/system.md#color as ❌/✅ pairs.

const meta = { title: 'System/Color' } satisfies Meta

export default meta

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: spacing.space2,
	},
	// ❌ an accent picked by hand, outside the theme.
	badButton: {
		height: 36,
		paddingInline: 16,
		borderWidth: 0,
		borderRadius: 8,
		backgroundColor: {
			default: '#4F46E5',
			':hover': { default: null, [canHover]: '#4338CA' },
		},
		color: '#FFFFFF',
		fontSize: 13,
		cursor: 'pointer',
	},
	badBadge: {
		paddingInline: 8,
		paddingBlock: 2,
		borderRadius: 999,
		backgroundColor: '#FEE2E2',
		color: '#B91C1C',
		fontSize: 12,
	},
	panel: {
		display: 'grid',
		padding: spacing.space1,
		borderRadius: shape.container,
	},
	item: {
		paddingInline: spacing.space3,
		paddingBlock: spacing.space2,
		borderRadius: shape.bg,
		cursor: 'default',
	},
	// ❌ one gray for every surface and both modes.
	badHover: {
		backgroundColor: {
			default: null,
			':hover': { default: null, [canHover]: '#F3F4F6' },
		},
	},
	goodHover: {
		backgroundColor: {
			default: null,
			':hover': { default: null, [canHover]: colors.hover },
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
	},
})

const rows = ['Rename', 'Duplicate', 'Move to…']

function RaisedList(props: { hover: typeof s.badHover | typeof s.goodHover }) {
	return (
		<div {...surface({ level: 3, scope: true }, s.panel)}>
			<For each={rows}>
				{(row) => (
					<div {...stylex.attrs(s.item, props.hover)}>
						<span {...text()}>{row}</span>
					</div>
				)}
			</For>
		</div>
	)
}

export const Rules: StoryObj = {
	render: () => (
		<Page>
			<Pair
				rule="hard-coded hex accent"
				fix="button() on the brand roles"
				bad={() => (
					<div {...stylex.attrs(s.row)}>
						<button type="button" {...stylex.attrs(s.badButton)}>
							Publish
						</button>
					</div>
				)}
				good={() => (
					<div {...stylex.attrs(s.row)}>
						<button type="button" {...button()}>
							Publish
						</button>
						<button type="button" {...button({ variant: 'secondary' })}>
							Preview
						</button>
					</div>
				)}
			/>
			<Pair
				rule="red for something that is not an error"
				fix="Badge color, danger only for errors"
				bad={() => (
					<div {...stylex.attrs(s.row)}>
						<span {...stylex.attrs(s.badBadge)}>Hot</span>
						<span {...stylex.attrs(s.badBadge)}>Payment failed</span>
					</div>
				)}
				good={() => (
					<div {...stylex.attrs(s.row)}>
						<Badge color="info">Hot</Badge>
						<Badge color="danger">Payment failed</Badge>
					</div>
				)}
			/>
			<Pair
				rule="fixed gray hover"
				fix="colors.hover on a raised surface()"
				bad={() => <RaisedList hover={s.badHover} />}
				good={() => <RaisedList hover={s.goodHover} />}
			/>
		</Page>
	),
}
