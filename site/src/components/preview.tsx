import {
	IconCheck,
	IconCopy,
	IconMaximize2,
	IconMinimize2,
	IconPause,
	IconPlay,
	IconRotateCcw,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button } from '@celados/glaze/stylex/button'
import { switchStyle } from '@celados/glaze/stylex/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import { colors, font, motion, shape, size } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import { dynamic, type JSX } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/solid/switch'
import {
	createMemo,
	createSignal,
	Errored,
	Loading,
	onSettled,
	Show,
	useContext,
} from 'solid-js'

import type { Example } from '../content/types'

import { fetchCode } from '../lib/code'
import { SettingsContext } from '../lib/settings-context'
import { themeStyles } from '../lib/theme'
import { InspectOverlay } from './inspect-overlay'

const canHover = '@media (hover: hover) and (pointer: fine)'

// FF's ComponentPreview (lib/docs/ComponentPreview.tsx): a hairline frame with
// a tab bar (Preview / Code on the left, Inspect on the right) over a padded
// stage, or over the example's code in place of the stage.
const s = stylex.create({
	frame: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		flexDirection: 'column',
		gap: 0,
		width: '100%',
		// The frame keeps the page's line box, as FF's does: a demo's own text sets its
		// line height, so only a stage with no text shows it.
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		// FF border-border/60, and border-foreground/40 while focus is inside.
		borderColor: {
			default: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
			':focus-within': `color-mix(in oklab, ${colors.foreground} 40%, transparent)`,
		},
		borderRadius: shape.container,
		transitionProperty: 'border-color',
		transitionDuration: '150ms',
		transitionTimingFunction: 'ease-out',
	},
	bar: {
		position: 'relative',
		zIndex: 70,
		display: 'flex',
		alignItems: 'center',
		gap: 0,
		minHeight: 52,
		padding: 12,
		boxSizing: 'border-box',
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
		backgroundColor: colors.background,
		// The frame's corners; `inherit` would read the Tabs root (`display: contents`).
		borderTopLeftRadius: shape.container,
		borderTopRightRadius: shape.container,
	},
	tools: {
		marginInlineStart: 'auto',
		display: 'flex',
		alignItems: 'center',
		gap: 4,
	},
	body: {
		overflow: 'hidden',
		borderBottomLeftRadius: shape.container,
		borderBottomRightRadius: shape.container,
	},
	// With no bar above it, the content owns all four corners.
	bodyHeadless: {
		borderTopLeftRadius: shape.container,
		borderTopRightRadius: shape.container,
	},
	// FF's DarkPreview (`dark bg-background` in the frame's radius): the
	// theme's ground fills behind the frame, whatever the page's theme.
	forced: {
		borderRadius: shape.container,
		color: colors.foreground,
		backgroundColor: colors.background,
		colorScheme: colors.scheme,
	},
	panel: { borderRadius: 0, outlineWidth: 0 },
	stage: {
		position: 'relative',
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		minHeight: 120,
		boxSizing: 'border-box',
		paddingInline: { default: 16, '@media (min-width: 640px)': 32 },
		paddingBlock: 48,
		backgroundColor: colors.background,
		outline: 'none',
	},
	// FF's per-example stage options (ComponentPreview `padding`, `align`,
	// `minHeightClass`).
	padCompact: { paddingInline: 16, paddingBlock: 16 },
	padResponsive: {
		paddingInline: { default: 16, '@media (min-width: 640px)': 32 },
		paddingBlock: { default: 16, '@media (min-width: 640px)': 48 },
	},
	padNone: { paddingInline: 0, paddingBlock: 0 },
	alignTop: { alignItems: 'flex-start' },
	alignBottom: { alignItems: 'flex-end' },
	minHeight: (height: number) => ({ minHeight: height }),
	height: (height: number) => ({ height, minHeight: 0 }),
	// The Code tab: the highlighted source on the frame's own ground, 13/20
	// mono with 16px around it, as long as the example (FF has no cap).
	// It scrolls sideways in a ScrollArea, as FF's code block.
	code: {
		minHeight: 120,
		boxSizing: 'border-box',
		padding: 16,
		fontFamily: font.mono,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	// FF's Inspect is its Switch row with `h-8 px-2 rounded-md`: the row's own
	// vertical padding (4px at compact size) and a 6px corner under every shape.
	inspectRow: {
		height: 32,
		boxSizing: 'border-box',
		paddingInline: 8,
		paddingBlock: size.switchRowPy,
		borderRadius: 6,
	},
	// FF's Inspect label sits on the site's 13/20 (text-site-body), not the
	// library switch label's 1.5.
	inspectLabel: { lineHeight: size.bodyLine },
	// Until the fragment arrives, or when it cannot.
	pending: { margin: 0, color: colors.mutedForeground },
	copy: { color: colors.mutedForeground },
	// FF's header buttons (replay, expand): 40px, muted until hovered.
	tool: {
		position: 'relative',
		width: 40,
		height: 40,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
	},
	// The expand button's dot: the preview has a larger view (desktop only;
	// on a phone the preview already fills the width).
	hint: {
		display: { default: 'none', '@media (min-width: 1024px)': 'block' },
		position: 'absolute',
		right: 6,
		bottom: 6,
		width: 6,
		height: 6,
		borderRadius: '50%',
		backgroundColor: colors.accent,
		pointerEvents: 'none',
	},
	// Expanded: the frame is a layer over the window, inset 24px, springing
	// from where it sat; a page-colored backdrop hides both side columns.
	layer: {
		position: 'fixed',
		zIndex: 1001,
		height: 'auto',
		backgroundColor: colors.background,
		transitionProperty: 'border-color, top, left, width, height',
		transitionDuration: {
			default: motion.slowSpringDuration,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: motion.slowSpringEasing,
	},
	box: (top: number, left: number, width: number, height: number) => ({
		top,
		left,
		width,
		height,
	}),
	backdrop: {
		position: 'fixed',
		inset: 0,
		zIndex: 1000,
		backgroundColor: colors.background,
	},
	placeholder: (height: number) => ({ height }),
	// The content takes the layer's height; a long demo scrolls inside it.
	fill: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		minHeight: 0,
	},
	// The stage scrolls in a ScrollArea; expanded, the frame fills the layer
	// and the stage at least the frame.
	stageFrame: { display: 'flex', flexDirection: 'column' },
	stageViewport: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	stageContent: { display: 'flex', flexDirection: 'column', minHeight: '100%' },
	fillStage: { flexGrow: 1, minHeight: 0 },
	// FF's caption under a frame: 12px under it, centered, the caption role.
	captioned: { display: 'flex', flexDirection: 'column', gap: 12 },
	caption: {
		margin: 0,
		paddingBottom: 8,
		textAlign: 'center',
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
})

/**
 * FF's Inspect toggle: its labeled Switch row at h-8 px-2. Glaze's styled
 * Switch fixes the row at the control height, so the row is composed here
 * from UI SDK's switch and Glaze's switch styles.
 */
function InspectSwitch(props: {
	checked: boolean
	onChange: (checked: boolean) => void
}) {
	const sw = switchStyle()
	return (
		<label {...sw.row(s.inspectRow)}>
			<SdkSwitch
				checked={props.checked}
				onCheckedChange={(checked) => props.onChange(checked)}
				{...sw.track()}
			>
				<SwitchThumb {...sw.thumb()} />
			</SdkSwitch>
			<span {...sw.label(s.inspectLabel)}>Inspect</span>
		</label>
	)
}

/** Copies the example's source; a check confirms it for two seconds. */
function CopyCode(props: { code: string }) {
	const [copied, setCopied] = createSignal(false)
	let timer = 0
	onSettled(() => () => clearTimeout(timer))
	const copy = async () => {
		await navigator.clipboard.writeText(props.code)
		setCopied(true)
		clearTimeout(timer)
		timer = window.setTimeout(() => setCopied(false), 2000)
	}
	return (
		<Tooltip>
			<TooltipTrigger
				render={(trigger) => (
					<button
						{...trigger}
						{...button({ variant: 'ghost', iconOnly: true }, s.copy)}
						type="button"
						aria-label="Copy code"
						onClick={copy}
					>
						<Show
							when={copied()}
							fallback={<IconCopy size={16} stroke-width={1.5} />}
						>
							<IconCheck size={16} stroke-width={1.5} />
						</Show>
					</button>
				)}
			/>
			<TooltipContent>{copied() ? 'Copied' : 'Copy code'}</TooltipContent>
		</Tooltip>
	)
}

/** A header button with its tooltip: FF's replay and expand. */
function ToolButton(props: {
	label: string
	tooltip?: string
	pressed?: 'true' | 'false'
	onClick: () => void
	children: JSX.Element
}) {
	return (
		<Tooltip>
			<TooltipTrigger
				render={(trigger) => (
					<button
						{...trigger}
						{...button({ variant: 'ghost', iconOnly: true }, s.tool)}
						type="button"
						aria-label={props.label}
						aria-pressed={props.pressed}
						onClick={() => props.onClick()}
					>
						{props.children}
					</button>
				)}
			/>
			<TooltipContent>{props.tooltip ?? props.label}</TooltipContent>
		</Tooltip>
	)
}

type Box = { top: number; left: number; width: number; height: number }

/**
 * The frame's Expand (FF's PlaygroundLayout `expandable`): the frame's own box
 * moves, so the demo keeps its state. It turns fixed and springs from its
 * place on the page to the window inset 24px; a placeholder holds its place.
 * Collapsing springs back to the placeholder, then the frame returns to flow.
 */
function createExpand(
	frame: () => HTMLElement,
	placeholder: () => HTMLElement,
) {
	const [box, setBox] = createSignal<Box | undefined>()
	const [held, setHeld] = createSignal<number | undefined>()
	const [expanded, setExpanded] = createSignal(false)
	const rect = (el: HTMLElement): Box => {
		const r = el.getBoundingClientRect()
		return { top: r.top, left: r.left, width: r.width, height: r.height }
	}
	const target = (): Box => ({
		top: 24,
		left: 24,
		width: window.innerWidth - 48,
		height: window.innerHeight - 48,
	})
	// Two frames: the start box paints before the target is set, so it
	// transitions.
	const next = (fn: () => void) =>
		requestAnimationFrame(() => requestAnimationFrame(fn))
	const open = () => {
		const from = rect(frame())
		setHeld(from.height)
		setBox(from)
		setExpanded(true)
		next(() => setBox(target()))
	}
	const close = () => {
		setExpanded(false)
		setBox(rect(placeholder()))
		const el = frame()
		const land = () => {
			if (expanded()) return
			setBox(undefined)
			setHeld(undefined)
		}
		const ms = parseFloat(getComputedStyle(el).transitionDuration) * 1000 || 0
		setTimeout(land, ms + 50)
	}
	onSettled(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== 'Escape' || !expanded() || event.defaultPrevented)
				return
			event.preventDefault()
			close()
		}
		const onResize = () => expanded() && setBox(target())
		window.addEventListener('keydown', onKey)
		window.addEventListener('resize', onResize)
		return () => {
			window.removeEventListener('keydown', onKey)
			window.removeEventListener('resize', onResize)
		}
	})
	return {
		box,
		held,
		expanded,
		toggle: () => (expanded() ? close() : open()),
	}
}

/**
 * The Code tab's highlighted source, fetched the first time the tab opens
 * (site/vite/example-code.ts): the page's HTML and JS carry none of it, so
 * find-in-page does not see code in a tab never opened.
 */
function CodeFragment(props: { href: string }) {
	const html$ = createMemo(() => fetchCode(props.href))
	return (
		<Errored
			fallback={(error) => (
				<p {...stylex.props(s.code, s.pending)}>{String(error())}</p>
			)}
		>
			<Loading fallback={<p {...stylex.props(s.code, s.pending)}>Loading…</p>}>
				<div
					data-preview-code=""
					{...stylex.props(s.code)}
					// oxlint-disable-next-line solid/no-innerhtml -- build-time highlighted source of our own example
					innerHTML={html$()}
				/>
			</Loading>
		</Errored>
	)
}

/**
 * An example in FF's frame: Preview shows it live on a stage, Code its
 * highlighted source, and Inspect (on the Preview) measures what is under the
 * pointer: rulers, box model, type.
 */
export function Preview(props: { example: Example }) {
	const Demo = dynamic(() => props.example.Component)
	const [tab, setTab] = createSignal<'preview' | 'code'>('preview')
	// The Code tab fetches its source when first opened and keeps it.
	const [codeOpened, setCodeOpened] = createSignal(false)
	// A built example's code is fetched; a playground's is written live.
	const href = () => {
		const code = props.example.code
		return 'href' in code ? code.href : undefined
	}
	const written = () => {
		const code = props.example.code
		return 'html' in code ? code.html : ''
	}
	const [inspect, setInspect] = createSignal(false)
	// Replay mounts the demo afresh.
	const [run, setRun] = createSignal(1)
	// Playback pauses a demo that runs on its own, in place.
	const [paused, setPaused] = createSignal(false)
	let frame!: HTMLDivElement
	let stage!: HTMLDivElement
	let placeholder!: HTMLDivElement
	const expand = createExpand(
		() => frame,
		() => placeholder,
	)
	const replayLabel = () =>
		props.example.replay === true ? 'Replay animation' : props.example.replay
	const view = (
		<>
			<Show when={expand.held()}>
				{(height) => (
					<>
						<div
							ref={(el) => (placeholder = el)}
							{...stylex.props(s.placeholder(height()))}
						/>
						<div aria-hidden="true" {...stylex.props(s.backdrop)} />
					</>
				)}
			</Show>
			<div
				ref={(el) => (frame = el)}
				data-preview-frame=""
				// A keyboard scope: keys pressed in the frame are the example's, not
				// the site's shortcuts (the settings keys, the page arrows).
				data-keyboard-scope=""
				{...stylex.props(
					s.frame,
					expand.box() && s.layer,
					expand.box() &&
						s.box(
							expand.box()!.top,
							expand.box()!.left,
							expand.box()!.width,
							expand.box()!.height,
						),
				)}
			>
				<Tabs
					value={tab()}
					onValueChange={(value) => {
						if (!value) return
						if (value === 'code') setCodeOpened(true)
						setTab(value)
					}}
				>
					<Show when={!props.example.hideHeader}>
						<div {...stylex.props(s.bar)}>
							<TabsList aria-label="Example">
								<TabsTab value="preview" label="Preview" />
								<TabsTab value="code" label="Code" />
							</TabsList>
							<div {...stylex.props(s.tools)}>
								<Show
									when={tab() === 'preview'}
									fallback={<CopyCode code={props.example.code.source} />}
								>
									{/* Toggling must leave whatever the demo holds open (a menu, a
							    popover) open: inspecting that state is the point. Menus
							    dismiss on an outside pointerdown and on focus leaving. */}
									<span
										data-inspect-ui=""
										onPointerDown={(e) => e.stopImmediatePropagation()}
										onMouseDown={(e) => {
											e.preventDefault()
											e.stopImmediatePropagation()
										}}
									>
										<InspectSwitch checked={inspect()} onChange={setInspect} />
									</span>
								</Show>
								<Show when={props.example.playback}>
									<ToolButton
										label={paused() ? 'Play' : 'Pause'}
										onClick={() => setPaused((value) => !value)}
									>
										<Show
											when={paused()}
											fallback={<IconPause size={16} stroke-width={1.5} />}
										>
											<IconPlay size={16} stroke-width={1.5} />
										</Show>
									</ToolButton>
								</Show>
								<Show when={replayLabel()}>
									{(label) => (
										<ToolButton
											label={label()}
											onClick={() => setRun((n) => n + 1)}
										>
											<IconRotateCcw size={16} stroke-width={1.5} />
										</ToolButton>
									)}
								</Show>
								<Show when={props.example.expandable}>
									<ToolButton
										label={
											expand.expanded() ? 'Collapse preview' : 'Expand preview'
										}
										tooltip={expand.expanded() ? 'Collapse' : 'Expand'}
										pressed={expand.expanded() ? 'true' : 'false'}
										onClick={expand.toggle}
									>
										<Show
											when={expand.expanded()}
											fallback={<IconMaximize2 size={16} stroke-width={1.5} />}
										>
											<IconMinimize2 size={16} stroke-width={1.5} />
										</Show>
										<Show when={!expand.expanded()}>
											<span aria-hidden="true" {...stylex.props(s.hint)} />
										</Show>
									</ToolButton>
								</Show>
							</div>
						</div>
					</Show>
					<div
						{...stylex.props(
							s.body,
							props.example.hideHeader && s.bodyHeadless,
							expand.box() && s.fill,
						)}
					>
						<TabsPanel
							value="preview"
							keepMounted
							styles={[s.panel, expand.box() && tab() === 'preview' && s.fill]}
						>
							<ScrollArea styles={[s.stageFrame, expand.box() && s.fillStage]}>
								<ScrollAreaViewport styles={s.stageViewport}>
									<ScrollAreaContent styles={s.stageContent}>
										<div
											ref={(el) => (stage = el)}
											data-preview-stage=""
											{...stylex.props(
												s.stage,
												props.example.stage?.padding === 'compact' &&
													s.padCompact,
												props.example.stage?.padding === 'responsive' &&
													s.padResponsive,
												props.example.stage?.padding === 'none' && s.padNone,
												props.example.stage?.align === 'top' && s.alignTop,
												props.example.stage?.align === 'bottom' &&
													s.alignBottom,
												props.example.stage?.minHeight !== undefined &&
													s.minHeight(props.example.stage.minHeight),
												props.example.stage?.height !== undefined &&
													s.height(props.example.stage.height),
												expand.box() && s.fillStage,
											)}
										>
											<Show when={run()} keyed>
												{(_run) => <Demo paused={paused()} />}
											</Show>
										</div>
									</ScrollAreaContent>
								</ScrollAreaViewport>
								<ScrollAreaScrollbar />
							</ScrollArea>
						</TabsPanel>
						<TabsPanel value="code" hiddenUntilFound styles={s.panel}>
							<ScrollArea>
								<ScrollAreaViewport>
									<ScrollAreaContent>
										<Show when={codeOpened()}>
											<Show
												when={href()}
												fallback={
													<div
														data-preview-code=""
														{...stylex.props(s.code)}
														// oxlint-disable-next-line solid/no-innerhtml -- a playground's code, escaped as it is written
														innerHTML={written()}
													/>
												}
											>
												{(href) => <CodeFragment href={href()} />}
											</Show>
										</Show>
									</ScrollAreaContent>
								</ScrollAreaViewport>
								<ScrollAreaScrollbar orientation="horizontal" />
							</ScrollArea>
						</TabsPanel>
					</div>
				</Tabs>
				<Show when={inspect() && tab() === 'preview'}>
					<InspectOverlay frame={frame} content={stage} />
				</Show>
			</div>
		</>
	)
	const settings = useContext(SettingsContext).settings
	const themed = (
		<Show when={props.example.theme} fallback={view}>
			{(theme) => (
				<div
					{...stylex.props(
						...themeStyles({ ...settings(), mode: theme() }),
						s.forced,
					)}
				>
					{view}
				</div>
			)}
		</Show>
	)
	return (
		<Show when={props.example.caption} fallback={themed}>
			{(caption) => (
				<div {...stylex.props(s.captioned)}>
					{themed}
					<p {...stylex.props(s.caption)}>{caption()}</p>
				</div>
			)}
		</Show>
	)
}
