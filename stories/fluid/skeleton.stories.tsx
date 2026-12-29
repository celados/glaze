import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { colors, shape } from '../../src/styles/tokens.stylex'
import { skeleton } from '../../src/stylex/skeleton'
import { previewStory } from '../previews/preview-story'

// `skeleton()`: a loading placeholder as a style function (shadcn/FF Skeleton).
// It has no size of its own; the app sizes it with StyleX. Placeholders are
// hidden from assistive tech and the region says it is busy.
const meta = { title: 'Fluid/Skeleton' } satisfies Meta

export default meta

const s = stylex.create({
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 320,
		padding: 16,
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	row: { display: 'flex', alignItems: 'center', gap: 12 },
	lines: { display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1 },
	avatar: { width: 32 },
	title: { height: 12, width: '60%' },
	meta: { height: 10, width: '35%' },
	media: { height: 120 },
	text: { height: 10 },
	short: { width: '70%' },
	shapes: { display: 'flex', alignItems: 'center', gap: 16 },
	block: { width: 64, height: 40 },
	line: { width: 120, height: 12 },
	circle: { width: 40 },
})

/** A card loading: avatar, title and meta lines, media, two text lines. */
export const Default = previewStory(() => (
	<div aria-busy="true" aria-label="Loading post" {...stylex.props(s.card)}>
		<div {...stylex.props(s.row)}>
			<span
				aria-hidden="true"
				data-testid="skeleton-circle"
				{...skeleton({ shape: 'circle' }, s.avatar)}
			/>
			<div {...stylex.props(s.lines)}>
				<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.title)} />
				<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.meta)} />
			</div>
		</div>
		<span
			aria-hidden="true"
			data-testid="skeleton-block"
			{...skeleton({}, s.media)}
		/>
		<For each={[false, true]}>
			{(short) => (
				<span
					aria-hidden="true"
					{...skeleton({ shape: 'line' }, s.text, short && s.short)}
				/>
			)}
		</For>
	</div>
))

/** The three shapes, pulsing and `still`. */
export const Shapes = previewStory(() => (
	<div {...stylex.props(s.lines)}>
		<For each={[false, true]}>
			{(still) => (
				<div {...stylex.props(s.shapes)} data-still={still ? '' : undefined}>
					<span aria-hidden="true" {...skeleton({ still }, s.block)} />
					<span
						aria-hidden="true"
						{...skeleton({ shape: 'line', still }, s.line)}
					/>
					<span
						aria-hidden="true"
						{...skeleton({ shape: 'circle', still }, s.circle)}
					/>
				</div>
			)}
		</For>
	</div>
))
