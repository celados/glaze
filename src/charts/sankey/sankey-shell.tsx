// Ported from bklit-tanstack-charts (MIT) migrated/charts/sankey-chart.tsx at 9bdabac.
// Bklit SankeyChart on TanStack Charts: native sankeyDiagram layout, the native tooltip, and the `motion()` renderer for the
// entrance. The connected-flow hover dim is static scoped CSS driven by per-index custom properties on the host (sankey/hover-css.ts).
import type { JSX } from '@solidjs/web'
import type {
	ChartInteractionController,
	ChartPoint,
	ChartRendererRenderContext,
} from '@tanstack/charts'

import { defineChart } from '@tanstack/charts/scene'
import {
	createEffect,
	createMemo,
	createUniqueId,
	Show,
	untrack,
} from 'solid-js'

import type { ChildTable } from '../table'
import type { SankeyHoverFocus } from './hover-css'
import type { SankeyLinkProps } from './link'
import type { SankeyDatum, SankeyInputData, SankeyInputLinkRow } from './marks'
import type { SankeyNodeProps } from './node'
import type { SankeyChartProps } from './sankey-props'
import type { SankeyTooltipProps } from './tooltip'
import type { Margin, SankeyLinkDatum, SankeyNodeDatum } from './types'

import { toCssEase } from '../../motion/chart/enter-transition'
import { TOOLTIP_MOTION } from '../../motion/chart/tooltip/defaults'
import { bklitTooltipPlacement } from '../../motion/chart/tooltip/tooltip-portal'
import { bklitTooltip } from '../../motion/chart/tooltip/tooltip-presence'
import { Chart, chartMotionRenderer } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { alignEntrance } from '../entrance/entrance-align'
import { erase } from '../erased-types'
import { hasText } from '../guards'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { CHART_PALETTE } from '../palette'
import { ResourceHost } from '../resource-host'
import { armHold } from '../size/parent-size-arm'
import { cssOf } from '../style'
import { joinClasses, propsFor } from '../table'
import { parseAspectRatio } from '../theme'
import { useTapFocus } from '../touch-focus'
import { rowOf, sanitizeSankeyData } from './data'
import { SANKEY_ENTRANCE_ORIGINS, toNativeTransition } from './entrance'
import {
	createSankeyFocus,
	SANKEY_LINK_POINT_MARK_ID,
	SANKEY_NODE_POINT_MARK_ID,
} from './focus'
import {
	createSankeyHoverWriter,
	sankeyHoverCss,
	sankeyHoverSets,
	sankeyHoverVars,
	sankeyIndexCss,
} from './hover-css'
import { buildSankeyGradients, createSankeyMark, intFmt } from './marks'
import { SankeyTooltipBody, sankeyTooltipContent } from './tooltip'

const DEFAULT_MARGIN: Margin = { bottom: 40, left: 180, right: 180, top: 40 }
const DEFAULT_ANIMATION_MS = 1100
// `initial: "always"` replays the entrance on hydrated (server-rendered) SVG too.
const RENDERER = chartMotionRenderer({ initial: 'always' })
const RENDERER_STYLE: JSX.CSSProperties = { width: '100%' }
const formatInt = (value: number): string => intFmt.format(value)

const isNodeMark = (
	point: { readonly markId: string } | null | undefined,
): boolean => point?.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) === true

/** The node or flow a focused point stands for, by index (a flow's index is its position in the data). */
const hoverFocusOf = (
	point: ChartPoint<SankeyDatum, number, number> | null,
	links: readonly object[],
): SankeyHoverFocus | null => {
	const row = rowOf(point ?? undefined)
	if (isNodeMark(point) && row.key !== undefined) {
		return { node: row.key }
	}
	if (point?.markId === SANKEY_LINK_POINT_MARK_ID && row.data !== undefined) {
		return { link: links.indexOf(row.data) }
	}
	return null
}

/** Reactive chart state passed to `SankeyShell`'s `overlay` render function. */
export interface SankeyChartState {
	/** Sanitized node list. */
	readonly nodes: () => readonly SankeyNodeDatum[]
	/** Sanitized positive-value link list. */
	readonly links: () => readonly SankeyLinkDatum[]
	/** Chart width in px. */
	readonly width: () => number
	/** Chart height in px. */
	readonly height: () => number
	/** Inner plot width in px (chart width minus side margins). */
	readonly innerWidth: () => number
	/** Inner plot height in px (chart height minus vertical margins). */
	readonly innerHeight: () => number
	/** Resolved margins around the flow diagram in px. */
	readonly margin: () => Margin
	/** Index of the hovered/focused node, or `null`. */
	readonly hoveredNodeIndex: () => number | null
	/** Index of the hovered/focused link, or `null`. */
	readonly hoveredLinkIndex: () => number | null
	/** Hovered/focused node datum, or `null`. */
	readonly hoveredNode: () => SankeyNodeDatum | null
	/** Hovered/focused link datum, or `null`. */
	readonly hoveredLink: () => SankeyLinkDatum | null
	/** Moves native focus to a node by index (`null` clears). */
	readonly setHoveredNodeIndex: (index: number | null) => void
	/** Moves native focus to a link by index (`null` clears). */
	readonly setHoveredLinkIndex: (index: number | null) => void
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface SankeyShellProps extends SankeyChartProps {
	/** Role -> props in paint order (sankey/sankey-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the chart host with live accessors for layout and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: SankeyChartState) => JSX.Element
}

/**
 * Flow diagram shell: server-renders and replays its enter animation after hydration.
 * Hovering a node or a flow dims everything not connected to it through static scoped CSS.
 */
export function SankeyShell(props: SankeyShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	let indexStyleEl: HTMLStyleElement | undefined

	const idPrefix = `s${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const data = createMemo(() => sanitizeSankeyData(props.data))
	const linkConfig = createMemo<SankeyLinkProps>(
		() => propsFor<SankeyLinkProps>(props.table, 'sankeyLink')[0] ?? {},
	)
	const nodeConfig = createMemo<SankeyNodeProps>(
		() => propsFor<SankeyNodeProps>(props.table, 'sankeyNode')[0] ?? {},
	)
	const tooltipConfig = createMemo<SankeyTooltipProps | undefined>(
		() => propsFor<SankeyTooltipProps>(props.table, 'sankeyTooltip')[0],
	)
	const margin = createMemo<Margin>(() => ({
		...DEFAULT_MARGIN,
		...props.margin,
	}))
	const animationDuration = () =>
		props.animationDuration ?? DEFAULT_ANIMATION_MS
	const nodeWidth = () => props.nodeWidth ?? 16
	const nodePadding = () => props.nodePadding ?? 24

	const definition = createMemo(() => {
		const input: SankeyInputData = data()
		const linkCfg = linkConfig()
		const nodeCfg = nodeConfig()
		const tooltipCfg = tooltipConfig()
		const m = margin()
		const durMs = animationDuration()
		const nw = nodeWidth()
		const np = nodePadding()
		const enter = props.enterTransition
		const useGradient = linkCfg.useGradient ?? true
		const formatValue = tooltipCfg?.formatValue ?? formatInt

		const nodeColor = (index: number): string => {
			if (hasText(nodeCfg.fill)) {
				return nodeCfg.fill
			}
			const node = input.nodes.at(index)
			const custom = nodeCfg.getNodeColor ?? linkCfg.getNodeColor
			if (custom !== undefined && node !== undefined) {
				return custom({ ...node, index }, index)
			}
			return CHART_PALETTE[index % CHART_PALETTE.length] ?? CHART_PALETTE[0]
		}

		const linkStroke = (
			row: SankeyInputLinkRow,
			sourceColor: string,
			gradientId: string | null,
		): string => {
			// bklit order: a pattern id wins over the flat stroke, getLinkColor and the gradient.
			if (linkCfg.getLinkPattern) {
				const index = input.links.indexOf(row.data)
				const patternId = linkCfg.getLinkPattern({ ...row.data, index }, index)
				if (hasText(patternId)) {
					return `url(#${patternId})`
				}
			}
			if (hasText(linkCfg.stroke)) {
				return linkCfg.stroke
			}
			if (linkCfg.getLinkColor) {
				const index = input.links.indexOf(row.data)
				return linkCfg.getLinkColor({ ...row.data, index }, index)
			}
			return gradientId === null ? sourceColor : `url(#${gradientId})`
		}

		// bklit lays out in `width - left - right`; once that is narrower than a node the columns run right to left (never an error).
		// The builder receives the scene width (the margins are 0 here, so it is the host width): no observer, no state.
		return defineChart(
			({ width }) => {
				const reversed = width - m.left - m.right < nw
				// The flow draw direction is a CSS rule keyed on the host attribute; set in the same synchronous build that lays the scene out,
				// so it is in place before first paint.
				host?.toggleAttribute('data-gc-reversed', reversed)
				return {
					gradients:
						useGradient &&
						!hasText(linkCfg.stroke) &&
						linkCfg.getLinkColor === undefined
							? buildSankeyGradients(input, nodeColor, reversed)
							: [],
					guides: false,
					// The side margins are applied by the mark (it places the columns, see layoutColumns); the chart keeps only top/bottom.
					margin: { bottom: m.bottom, left: 0, right: 0, top: m.top },
					marks: [
						createSankeyMark({
							data: input,
							enter: {
								durationMs: durMs,
								transition: toNativeTransition(enter, durMs),
							},
							labelOrientation: nodeCfg.labelOrientation ?? 'horizontal',
							lineCap: nodeCfg.lineCap ?? 4,
							linkStroke,
							nodeColor,
							nodePadding: np,
							nodeWidth: nw,
							sideMargin: { left: m.left, right: m.right },
							showLabels: nodeCfg.showLabels ?? true,
							showValueLabels: nodeCfg.showValueLabels ?? true,
							strokeOpacity: linkCfg.strokeOpacity ?? 0.5,
							useGradient,
						}),
					],
					scales: { x: null, y: null },
				}
			},
			{
				// A builder chart takes its interaction options (focus, tooltip) as the second argument; inside the built spec they are ignored.
				focus: createSankeyFocus<SankeyDatum>(),
				focusRing: false,
				tooltip:
					props.tooltip === false
						? false
						: {
								anchor: 'pointer',
								className: joinClasses('gc-sankey-tooltip', tooltipCfg?.class),
								content: sankeyTooltipContent(formatValue),
								motion: TOOLTIP_MOTION,
								offset: 16,
								portal: bklitTooltipPlacement({ pointerAnchor: true }),
								// bklit's sankey has no click handling (sankey/*.tsx): a click must not pin the tooltip (dialog role, re-placement, body
								// re-render), and click-then-leave hides it like a plain leave.
								sticky: false,
								use: bklitTooltip,
							},
			},
		)
	})

	const hoverVars = createMemo(() => {
		const raw = sankeyHoverVars(
			nodeConfig().fadedOpacity ?? 0.4,
			linkConfig().fadedOpacity ?? 0.1,
			linkConfig().strokeOpacity ?? 0.5,
		)
		return {
			'--gc-sk-lf': String(raw['--gc-sk-lf']),
			'--gc-sk-lh': String(raw['--gc-sk-lh']),
			'--gc-sk-lo': String(raw['--gc-sk-lo']),
			'--gc-sk-nf': String(raw['--gc-sk-nf']),
		}
	})

	// Controlled hover: drive the same native focus the pointer would.
	let interaction: ChartInteractionController<
		SankeyDatum,
		number,
		number
	> | null = null
	let scene:
		| ChartRendererRenderContext<SankeyDatum, number, number>['scene']
		| null = null

	const applyControlledHover = (target: number | null | undefined): void => {
		if (!interaction || target === undefined) {
			return
		}
		if (target === null) {
			interaction.setControlledFocus(null)
			return
		}
		const point = scene?.points.find(
			(candidate) =>
				candidate.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) &&
				rowOf(candidate).key === target,
		)
		if (point) {
			interaction.setControlledFocus(point)
		}
	}

	createEffect(
		() => props.hoveredNodeIndex,
		(target) => {
			applyControlledHover(target)
		},
	)

	useTapFocus(hostRef, () => interaction, { mode: 'tap' })
	const hoverWriter = createSankeyHoverWriter()
	const sizeStore = createOverlayStore(
		{ width: 0, height: 0 },
		(a, b) => a.width === b.width && a.height === b.height,
	)
	const focusStore = createOverlayStore<SankeyHoverFocus | null>(
		null,
		(a, b) => {
			if (a === null || b === null) return a === b
			if ('node' in a && 'node' in b) return a.node === b.node
			if ('link' in a && 'link' in b) return a.link === b.link
			return false
		},
	)
	const applyControlledLink = (target: number | null): void => {
		if (!interaction) return
		if (target === null) {
			interaction.setControlledFocus(null)
			return
		}
		const targetLink = untrack(data).links.at(target)
		if (!targetLink) return
		const point = scene?.points.find(
			(candidate) =>
				candidate.markId === SANKEY_LINK_POINT_MARK_ID &&
				rowOf(candidate).data === targetLink,
		)
		if (point) {
			interaction.setControlledFocus(point)
		}
	}
	const handleRender = (
		context: ChartRendererRenderContext<SankeyDatum, number, number>,
	): void => {
		interaction = context.interaction
		scene = context.scene
		sizeStore.set({ width: context.scene.width, height: context.scene.height })
		applyControlledHover(untrack(() => props.hoveredNodeIndex))
	}

	// Hover never touches Solid state or the definition: the focused node / flow and everything connected to it are written into the
	// chart's own per-index stylesheet (never on renderer-owned elements) and the static rules in sankey/hover-css.ts do the dim.
	const applyHover = (
		point: ChartPoint<SankeyDatum, number, number> | null,
	): void => {
		const { links, nodes } = untrack(data)
		const focus = hoverFocusOf(point, links)
		focusStore.set(focus)
		hoverWriter.write(
			indexStyleEl?.sheet ?? null,
			focus === null ? null : sankeyHoverSets(links, focus),
			{ links: links.length, nodes: nodes.length },
		)
	}

	const holdFocus = useKeyboardFocusHold(hostRef, () => interaction)
	const handleFocusChange = (
		point: ChartPoint<SankeyDatum, number, number> | null,
	): void => {
		holdFocus(point)
		applyHover(point)
		untrack(() => props.onNodeHoverChange)?.(
			isNodeMark(point) ? (rowOf(point ?? undefined).key ?? null) : null,
		)
	}

	// Entrance fades native motion cannot animate are the static rules in chart.css, driven by these wrapper vars and sibling-index()
	// (stagger is Chromium-only, under `@supports`).
	const hostStyle = createMemo((): JSX.CSSProperties => {
		const ease = toCssEase(props.enterTransition?.ease)
		const dur = Math.round(
			props.enterTransition?.duration === undefined
				? animationDuration()
				: props.enterTransition.duration * 1000,
		)
		const nodeCount = Math.max(1, data().nodes.length)
		return {
			'--gc-sankey-dur': `${dur}ms`,
			'--gc-sankey-ease': ease,
			'--gc-sankey-n': String(nodeCount),
			...hoverVars(),
			position: 'relative',
			'user-select': 'none',
			width: '100%',
			...cssOf(props.style),
		}
	})

	const replay = createMemo(() => ({ key: props.revealSignature ?? '' }), {
		equals: (a, b) => a.key === b.key,
	})
	const look = chartLook()
	const createChartState = (): SankeyChartState => {
		const size = useOverlayStore(sizeStore)
		const focus = useOverlayStore(focusStore)
		const hoveredNodeIndex = () => {
			if (props.hoveredNodeIndex !== undefined) return props.hoveredNodeIndex
			const current = focus()
			return current !== null && 'node' in current ? current.node : null
		}
		const hoveredLinkIndex = () => {
			const current = focus()
			return current !== null && 'link' in current ? current.link : null
		}
		return {
			nodes: () => data().nodes,
			links: () => data().links,
			width: () => size().width,
			height: () => size().height,
			innerWidth: () =>
				Math.max(0, size().width - margin().left - margin().right),
			innerHeight: () =>
				Math.max(0, size().height - margin().top - margin().bottom),
			margin,
			hoveredNodeIndex,
			hoveredLinkIndex,
			hoveredNode: () => {
				const idx = hoveredNodeIndex()
				return idx === null ? null : (data().nodes.at(idx) ?? null)
			},
			hoveredLink: () => {
				const idx = hoveredLinkIndex()
				return idx === null ? null : (data().links.at(idx) ?? null)
			},
			setHoveredNodeIndex: applyControlledHover,
			setHoveredLinkIndex: applyControlledLink,
			host: () => host,
		}
	}

	return (
		<div
			class={joinClasses(look.class, props.class)}
			data-gc-chart="sankey"
			data-gc-sk-hold=""
			data-gc-sk-id={idPrefix}
			data-slot="chart"
			ref={(el) => {
				host = el
			}}
			style={hostStyle()}
		>
			<style>{sankeyHoverCss()}</style>
			<style
				ref={(el) => {
					indexStyleEl = el
				}}
			>
				{sankeyIndexCss(idPrefix)}
			</style>
			<Show when={replay()} keyed>
				{(_replay) => {
					armHold(() => host, 'data-gc-sk-hold')
					alignEntrance(() => host, SANKEY_ENTRANCE_ORIGINS, 'frame')
					return (
						<Chart
							ariaDescription={props.ariaDescription}
							ariaLabel={props.ariaLabel ?? 'Sankey chart'}
							aspectRatio={parseAspectRatio(props.aspectRatio ?? '2 / 1')}
							definition={erase(definition())}
							idPrefix={idPrefix}
							onFocusChange={erase(handleFocusChange)}
							onRender={erase(handleRender)}
							renderer={RENDERER}
							renderTooltipBody={
								props.tooltip === false
									? undefined
									: (ctx) => (
											<SankeyTooltipBody
												config={tooltipConfig()}
												data={data()}
												defaultBody={ctx.defaultBody}
												points={ctx.points}
											/>
										)
							}
							style={RENDERER_STYLE}
						/>
					)
				}}
			</Show>
			<Show when={linkConfig().patterns}>
				{(patterns) => (
					<ResourceHost idPrefix={idPrefix} resources={patterns()} />
				)}
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}
