import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { Badge } from '../../src/components/badge'
import {
	Banner,
	BannerDescription,
	BannerTitle,
} from '../../src/components/banner'
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
} from '../../src/components/card'
import {
	Table,
	TableCell,
	TableHead,
	TableHeader,
	TableBody,
	TableRow,
} from '../../src/components/table'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import { touch } from '../../src/styles/touch'
import { badge } from '../../src/stylex/badge'
import { banner } from '../../src/stylex/banner'
import { card } from '../../src/stylex/card'
import { surface } from '../../src/stylex/surface'
import { table } from '../../src/stylex/table'
import { previewStory } from '../previews/preview-story'

// Style functions: the look of a component as spreadable props, so an app
// composes its own markup (a link that is the card, a router link that is the
// badge, a table in its own layout). `Compose` shows them in use;
// `ComponentsMatch` renders each component beside the same markup built from
// its style function, which tests/storybook/style-functions.spec.ts compares.
const meta = { title: 'Fluid/Style functions' } satisfies Meta

export default meta

const s = stylex.create({
	page: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 560,
		fontFamily: font.sans,
		fontSize: size.text,
		color: colors.foreground,
	},
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
	link: {
		position: 'relative',
		textDecoration: 'none',
		color: 'inherit',
		cursor: 'pointer',
	},
	pair: { display: 'flex', flexDirection: 'column', gap: 12 },
	box: { padding: 24 },
})

/**
 * A whole clickable card as one `<a>`, a badge as a link (a 44px touch target
 * composed into its part), a table in your own layout.
 */
export const Compose = previewStory(() => {
	const c = card({ interactive: true })
	const b = badge({ color: 'info' })
	const t = table()
	const raised = surface({ level: 3 }, s.box)
	return (
		<div data-testid="compose" {...stylex.props(s.page)}>
			<a href="#docs" {...c.root(s.link)}>
				<div {...c.header()}>
					<span {...c.eyebrow()}>Guide</span>
					<span {...c.title()}>Style functions</span>
					<p {...c.description()}>The whole card is the link.</p>
				</div>
			</a>
			<div {...stylex.props(s.row)}>
				<a href="#changes" {...b.root(touch.target, s.link)}>
					<span {...b.label()}>What is new</span>
				</a>
			</div>
			<table {...t.root()}>
				<thead>
					<tr {...t.headerRow()}>
						<th {...t.head()}>Name</th>
						<th {...t.head()}>Role</th>
					</tr>
				</thead>
				<tbody>
					<tr {...t.row()}>
						<td {...t.cell()}>Ada</td>
						<td {...t.cell()}>Engineer</td>
					</tr>
				</tbody>
			</table>
			<div {...raised}>A raised surface</div>
		</div>
	)
})

/** Each component beside its style-function twin (compared in the spec). */
export const ComponentsMatch = previewStory(() => {
	const c = card()
	const b = badge({ variant: 'dot', color: 'success' })
	const t = table()
	const bn = banner({ status: 'warning', description: true })
	return (
		<div data-testid="match" {...stylex.props(s.page)}>
			<div {...stylex.props(s.pair)}>
				<div data-pair="card" data-side="component">
					<Card>
						<CardHeader>
							<CardTitle>Title</CardTitle>
							<CardDescription>Description</CardDescription>
						</CardHeader>
					</Card>
				</div>
				<div data-pair="card" data-side="function">
					<div {...c.root()}>
						<div {...c.header()}>
							<span {...c.title()}>
								<span aria-hidden="true" {...c.titleGhost()}>
									Title
								</span>
								<span {...c.titleText()}>Title</span>
							</span>
							<p {...c.description()}>Description</p>
						</div>
					</div>
				</div>
			</div>
			<div {...stylex.props(s.row)}>
				<span data-pair="badge" data-side="component">
					<Badge variant="dot" color="success">
						Live
					</Badge>
				</span>
				<span data-pair="badge" data-side="function">
					<span {...b.root()}>
						<span {...b.dot()} />
						<span {...b.label()}>Live</span>
					</span>
				</span>
			</div>
			<div {...stylex.props(s.pair)}>
				<div data-pair="table" data-side="component">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<TableRow index={0}>
								<TableCell>Ada</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</div>
				<div data-pair="table" data-side="function">
					<div {...t.wrapper()}>
						<table {...t.root()}>
							<thead>
								<tr {...t.headerRow()}>
									<th {...t.head()}>Name</th>
								</tr>
							</thead>
							<tbody>
								<tr {...t.row()}>
									<td {...t.cell()}>Ada</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>
			<div {...stylex.props(s.pair)}>
				<div data-pair="banner" data-side="component">
					<Banner status="warning">
						<BannerTitle>Heads up</BannerTitle>
						<BannerDescription>Something needs attention.</BannerDescription>
					</Banner>
				</div>
				<div data-pair="banner" data-side="function">
					<div {...bn.host()}>
						<div {...bn.root()} role="status">
							<span aria-hidden="true" {...bn.glyph()}>
								<svg viewBox="0 0 24 24" {...bn.glyphIcon()} />
							</span>
							<p {...bn.title()}>Heads up</p>
							<p {...bn.description()}>Something needs attention.</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
})
