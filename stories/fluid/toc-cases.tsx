import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show } from 'solid-js'

import type { TocItem } from '../../src/primitives/toc'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '../../src/components/segmented-control'
import { Toc } from '../../src/components/toc'
import { createHeadings, createToc } from '../../src/primitives/toc'
import { colors, shape, size } from '../../src/styles/tokens.stylex'
import { Readout } from './input-story'

// FF's TableOfContents demos (app/docs/table-of-contents/page.tsx): a pane that
// scrolls on its own with the rail in its margin, 24px from the side and
// centered on its height. The pane is Glaze's ScrollArea, so the rail finds
// it (the nearest y-scrollable ancestor of the headings) and scrolls it, and
// leaves the page and its address alone.

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 12, width: 640 },
	frame: {
		position: 'relative',
		height: 420,
		width: '100%',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	frameShort: { height: 300 },
	pane: { width: '100%', height: '100%', borderRadius: 'inherit' },
	article: {
		boxSizing: 'border-box',
		maxWidth: 448 + 2 * 96,
		marginInline: 'auto',
		paddingBlock: 40,
		paddingInline: 96,
		fontFamily: 'inherit',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
	},
	h2: {
		marginTop: 28,
		marginBottom: 8,
		fontSize: size.title,
		lineHeight: size.titleLine,
		fontWeight: 600,
		color: colors.foreground,
	},
	h3: {
		marginTop: 20,
		marginBottom: 6,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontWeight: 600,
		color: colors.foreground,
	},
	p: { marginTop: 0, marginBottom: 10 },
	railLeft: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
	railRight: {
		position: 'absolute',
		right: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
	ticks: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	tick: {
		display: 'block',
		width: 14,
		height: 2,
		borderRadius: 1,
		backgroundColor: colors.border,
		transitionProperty: 'width, background-color',
		transitionDuration: '160ms',
	},
	tickOn: { width: 24, backgroundColor: colors.foreground },
	scaled: { scale: 0.75, transformOrigin: '0 0' },
})

/** FF's Guide: eight sections of one level. */
export const guide = [
	[
		'springs',
		'Springs, not durations',
		'Every motion in Fluid Functionalism runs on a spring, at 1 of 3 speeds from fast to slow. The bigger the thing that moves, the slower its spring. You pick a tier, never a number of milliseconds.',
	],
	[
		'exits',
		'Quick exits',
		'What leaves goes faster than it came, on a short tween with no bounce. A dismissal reads as done, not as the entrance played backwards.',
	],
	[
		'hover',
		'1 highlight per list',
		'Hover a list and 1 highlight glides from item to item under the pointer. It never blinks off between rows, so the eye follows 1 thing instead of many.',
	],
	[
		'weight',
		'Weight without reflow',
		'A selected label gets heavier, and the words around it stay where they were. A hidden copy at the heavier weight holds the width before the change.',
	],
	[
		'surfaces',
		'Surfaces that stack',
		'Menus, cards and dialogs sit on a ladder of surfaces, each with its hairline and shadow. What floats above the page reads as above it, in light and in dark.',
	],
	[
		'layers',
		'4 layers, 1 component',
		'Every component is built from primitives, style functions and motion an app can use on its own. Pick the component, or compose the layers.',
	],
	[
		'install',
		'1 package',
		'Glaze installs as 1 package and brings its springs, its motion and its styles along. Your app compiles its StyleX.',
	],
	[
		'skill',
		'A skill for your agent',
		'The Glaze skill teaches your coding agent the same rules. What it builds next to these components moves like them.',
	],
].map(([id, label, text]) => ({
	id: `guide-${id}`,
	label: label!,
	text: text!,
}))

/** FF's Handbook: h2 and h3 sections, one label long enough to be cut. */
export const handbook = [
	[
		'install',
		2,
		'Install',
		'1 package adds the rail with its springs, its hover highlight and the menus’ surface.',
	],
	[
		'requirements',
		3,
		'Requirements',
		'Solid 2, StyleX and UI SDK, like every Glaze component.',
	],
	[
		'headings',
		2,
		'Your headings',
		'Each heading needs an id for its link to point at. Most Markdown renderers add one.',
	],
	[
		'levels',
		3,
		'Levels',
		'Your h2 headings get the longest bars, and your h3 headings shorter ones, indented in the list.',
	],
	[
		'long-titles',
		3,
		'Long titles that do not fit in the list are cut short',
		'A heading longer than the list is cut short, and shows whole in a tooltip when you point at it.',
	],
	[
		'placement',
		2,
		'Placement',
		'Pin the rail in the page margin, 24px from the side and centered on the height of the view.',
	],
	[
		'sticky-header',
		3,
		'Sticky headers',
		'Give your headings a scroll-margin-top as tall as the header, plus some air. A click lands each heading there, and so do hash links.',
	],
	[
		'panes',
		3,
		'Scrolling panes',
		'In a pane that scrolls on its own, like this one, the rail finds the pane and scrolls it, and leaves the page and its address alone.',
	],
	[
		'access',
		2,
		'Keyboard and screen readers',
		'Every bar is a link, so the Tab key and a screen reader reach each section while the rail is closed.',
	],
	[
		'motion',
		3,
		'Reduced motion',
		'With reduced motion the list fades in place, and a click jumps straight to its section.',
	],
	[
		'try',
		2,
		'Try it',
		'Scroll this pane and watch the dark bar follow, then rest on the rail and click a section.',
	],
].map(([id, depth, label, text]) => ({
	id: `handbook-${id}`,
	depth: depth as number,
	label: label as string,
	text: text as string,
}))

/** Forty sections: more than a 300px pane has room for. */
export const long = Array.from({ length: 40 }, (_, index) => ({
	id: `long-${index + 1}`,
	depth: index % 4 === 0 ? 2 : 3,
	label: index % 4 === 0 ? `Chapter ${index / 4 + 1}` : `Section ${index + 1}`,
	text: 'A short paragraph, so the pane holds more headings than its rail has room for.',
}))

type Section = TocItem & { text: string }

/** A pane that scrolls on its own, with the article inside it. */
function Pane(props: {
	sections: readonly Section[]
	short?: boolean
	label: string
	ref?: (element: HTMLElement) => void
	children?: JSX.Element
}) {
	return (
		<div {...stylex.props(s.frame, props.short && s.frameShort)}>
			<ScrollArea styles={s.pane}>
				<ScrollAreaViewport
					role="region"
					aria-label={props.label}
					data-testid="toc-pane"
				>
					<ScrollAreaContent>
						<article ref={props.ref} {...stylex.props(s.article)}>
							<For each={props.sections}>
								{(section) => (
									<>
										{(section.depth ?? 2) === 2 ? (
											<h2 id={section.id} {...stylex.props(s.h2)}>
												{section.label}
											</h2>
										) : (
											<h3 id={section.id} {...stylex.props(s.h3)}>
												{section.label}
											</h3>
										)}
										<p {...stylex.props(s.p)}>{section.text}</p>
									</>
								)}
							</For>
						</article>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			{props.children}
		</div>
	)
}

/** The rail beside FF's Guide, on the left of a pane. */
export function GuideCase(props: { size?: 'default' | 'compact' }) {
	const [current, setCurrent] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(s.stack)}>
			<Pane sections={guide} label="Guide">
				<Toc
					items={guide}
					size={props.size}
					styles={s.railLeft}
					onActiveChange={setCurrent}
				/>
			</Pane>
			<Readout name="current">{current() ?? ''}</Readout>
		</div>
	)
}

/**
 * The Guide with keyboard focus on its third link, as a Tab into the rail
 * leaves it: the list is open around that row and lit there.
 */
export function KeyboardOpenCase() {
	let host: HTMLDivElement | undefined
	onSettled(() => {
		// The rail attaches its handlers on mount; focus lands a frame later.
		const frame = requestAnimationFrame(() => {
			const link = host?.querySelectorAll<HTMLElement>(
				'nav[data-slot="toc"] a',
			)[2]
			// TypeScript's DOM types lag the option.
			link?.focus({ focusVisible: true } as FocusOptions)
		})
		return () => cancelAnimationFrame(frame)
	})
	return (
		<div ref={(element) => (host = element)}>
			<GuideCase />
		</div>
	)
}

/** The Guide on a stage drawn at 75%: the rail reads its distances in drawn px. */
export function ScaledCase() {
	return (
		<div {...stylex.props(s.scaled)}>
			<GuideCase />
		</div>
	)
}

/** FF's Handbook: `createHeadings` reads the article, the rail on the right. */
export function HandbookCase() {
	const [article, setArticle] = createSignal<HTMLElement>()
	const items = createHeadings(article)
	return (
		<Pane sections={handbook} label="Handbook" ref={setArticle}>
			<Toc items={items()} side="right" styles={s.railRight} />
		</Pane>
	)
}

/** Forty sections in a 300px pane: the rail is cut to the view and windows its bars. */
export function LongCase() {
	return (
		<Pane sections={long} label="Long document" short>
			<Toc items={long} styles={s.railLeft} />
		</Pane>
	)
}

/** The app tracks the current section itself (`activeId`); the rail draws it and still scrolls on a click. */
export function ControlledCase() {
	const [active, setActive] = createSignal<string>(guide[2]!.id)
	return (
		<div {...stylex.props(s.stack)}>
			<SegmentedControl
				aria-label="Current section"
				value={active()}
				onValueChange={(value) => setActive(String(value))}
			>
				<For each={guide.slice(0, 4)}>
					{(section) => (
						<SegmentedControlItem value={section.id} label={section.label} />
					)}
				</For>
			</SegmentedControl>
			<Pane sections={guide} label="Guide">
				<Toc items={guide} activeId={active()} styles={s.railLeft} />
			</Pane>
		</div>
	)
}

/**
 * Built from `primitives/toc` alone: `createHeadings` reads the article and
 * `createToc` spies on it and follows the clicks, under the app's own ticks.
 */
export function PrimitivesCase() {
	const [article, setArticle] = createSignal<HTMLElement>()
	const items = createHeadings(article)
	const toc = createToc({ ids: () => items().map((item) => item.id) })
	return (
		<div {...stylex.props(s.stack)}>
			<Pane sections={guide} label="Guide" ref={setArticle}>
				<nav aria-label="Sections">
					<ul {...stylex.props(s.ticks)}>
						<For each={items()}>
							{(item) => (
								<li>
									<a
										href={`#${item.id}`}
										aria-label={item.label}
										aria-current={
											toc.isActive(item.id) ? 'location' : undefined
										}
										onClick={(event) => toc.navigate(event, item.id)}
									>
										<span
											{...stylex.props(
												s.tick,
												toc.isActive(item.id) && s.tickOn,
											)}
										/>
									</a>
								</li>
							)}
						</For>
					</ul>
				</nav>
			</Pane>
			<Show when={toc.activeId()}>
				{(id) => (
					<Readout name="primitive-active" label="Reading">
						{items().find((item) => item.id === id())?.label ?? ''}
					</Readout>
				)}
			</Show>
		</div>
	)
}
