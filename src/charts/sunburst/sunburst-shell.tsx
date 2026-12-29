// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst-chart.tsx at 9bdabac.
// Bklit SunburstChart on TanStack Charts: native `sunburst` mark inside `polar`, `motion()` entrance and drill, native focus and `onSelect` zoom.
// Custom pieces are documented in sunburst/sunburst-mark.ts, the parts live in sunburst/.
import type { JSX } from '@solidjs/web'
import type {
	ChartInteractionController,
	ChartPoint,
	ChartScene,
} from '@tanstack/charts'

import { createChartCursor } from '@tanstack/charts/cursor'
import { createEffect, createMemo, createSignal, Show, untrack } from 'solid-js'

import type { ChildTable } from '../table'
import type { ArcDatum, Focus, SunburstNode } from './arcs'
import type { SunburstBreadcrumbProps } from './breadcrumb'
import type { SunburstLabelsProps, SunburstSegmentProps } from './carriers'
import type { SunburstHintProps } from './hint'
import type { SunburstDatum } from './hub'
import type { SectorPush } from './push'
import type { SectorTrail, SunburstNativeNode } from './sunburst-mark'
import type { SunburstChartProps } from './sunburst-props'

import { clearAttribute, raiseAttribute } from '../../motion/chart/host-write'
import { Chart, chartMotionRenderer } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { useOverlayStore } from '../cartesian/focus-layer'
import { alignEntrance } from '../entrance/entrance-align'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { createResizeBox } from '../size/use-resize-box'
import { cssOf } from '../style'
import { joinClasses, propsFor } from '../table'
import { useTapFocus } from '../touch-focus'
import { buildArcs, defaultSunburstGrowPadding } from './arcs'
import { buildSunburstBreadcrumbItems, SunburstBreadcrumb } from './breadcrumb'
import {
	defaultSunburstColors,
	opacityForRelativeDepth,
	sunburstCssVars,
	withAlpha,
} from './colors'
import { buildDefinition } from './definition'
import { usePointerHold } from './focus'
import { SunburstHint } from './hint'
import { useControlledCursor, useHoverGrow, useHoverState } from './hover-grow'
import { isHub } from './hub'
import { SUNBURST_ENTRANCE_ORIGINS, sweepMsOf, useSunburstIntro } from './intro'
import { reapplyPush } from './push'
import { createSectorFeed, createSectorLayer } from './sunburst-layer'
import { useSunburstZoom } from './zoom'

const DEFAULT_SIZE = 520
const DEFAULT_HOVER_POP = 8
const DEFAULT_ARIA_DESCRIPTION =
	'Use arrow keys to inspect segments and Enter or Space to zoom into a branch. Once zoomed in, press Escape, or arrow to the center disc and press Enter or Space, to zoom out.'

const arcColor = (arc: ArcDatum): string =>
	arc.fill ??
	arc.color ??
	defaultSunburstColors.at(arc.categoryIndex % defaultSunburstColors.length) ??
	sunburstCssVars.slice1

const hoveredIndexOf = (
	datum: SunburstDatum | undefined,
	arcById: ReadonlyMap<string, ArcDatum>,
): number | null =>
	datum === undefined || isHub(datum)
		? null
		: (arcById.get(datum.id)?.arcIndex ?? null)

const RENDERER = chartMotionRenderer({ initial: 'always' })

/** Reactive chart state passed to `SunburstShell`'s `overlay` render function. */
export interface SunburstChartState {
	/** Root hierarchy node passed to the chart. */
	readonly data: () => SunburstNode
	/** Flattened arc geometry list in pre-order. */
	readonly arcs: () => readonly ArcDatum[]
	/** Map from node id to drill-down focus target. */
	readonly focusById: () => ReadonlyMap<string, Focus>
	/** Root node id. */
	readonly rootId: () => string
	/** Maximum depth of the hierarchy. */
	readonly maxDepth: () => number
	/** Configured chart diameter in px. */
	readonly size: () => number
	/** Active drill-down focus node. */
	readonly focus: () => Focus | undefined
	/** Active drill-down focus node id. */
	readonly focusId: () => string
	/** Drills down or out to the node with id `nextId`. */
	readonly zoomTo: (nextId: string) => void
	/** Index of the hovered/focused arc in `arcs()`, or `null`. */
	readonly hoveredArcIndex: () => number | null
	/** Hovered/focused arc datum, or `null`. */
	readonly hoveredArc: () => ArcDatum | null
	/** Sets the hovered arc by index (`null` clears). */
	readonly setHoveredArcIndex: (index: number | null) => void
	/** Sets the hovered arc by datum (`null` clears). */
	readonly setHoveredArc: (arc: ArcDatum | null) => void
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface SunburstShellProps extends SunburstChartProps {
	/** Role -> props in paint order (sunburst/sunburst-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the chart host with live accessors for hierarchy focus and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: SunburstChartState) => JSX.Element
}

/**
 * Hierarchical sunburst shell: concentric rings sized by value, enter sweep, drill-down zoom on click or Enter,
 * hover growth, center hub to zoom out, and keyboard navigation.
 */
export function SunburstShell(props: SunburstShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	let stage: HTMLDivElement | undefined

	const size = () => props.size ?? DEFAULT_SIZE
	const playKey = () => props.playKey ?? 0
	const hoverPop = () => props.hoverPop ?? DEFAULT_HOVER_POP
	const enterStaggerScale = () => props.enterStaggerScale ?? 1

	const model = createMemo(() => buildArcs(props.data))
	const [internalFocusId, setInternalFocusId] = createSignal(
		untrack(model).rootId,
	)
	const isFocusControlled = () => props.focusId !== undefined
	const focus = createMemo(() => {
		const m = model()
		const requested = isFocusControlled() ? props.focusId : internalFocusId()
		return (
			(requested !== undefined ? m.focusById.get(requested) : undefined) ??
			m.focusById.get(m.rootId)
		)
	})
	const focusId = () => focus()?.id ?? model().rootId
	const arcById = createMemo(
		() => new Map(model().arcs.map((arc) => [arc.id, arc])),
	)

	const segmentMap = createMemo(
		() =>
			new Map(
				propsFor<SunburstSegmentProps>(props.table, 'sunburstSegment').map(
					(seg) => [seg.index, seg] as const,
				),
			),
	)
	const hasCenter = createMemo(
		() => propsFor(props.table, 'sunburstCenter').length > 0,
	)
	const labelsConfig = createMemo(
		() =>
			propsFor<SunburstLabelsProps>(props.table, 'sunburstLabels')[0] ?? null,
	)
	const hintConfig = createMemo(
		() => propsFor<SunburstHintProps>(props.table, 'sunburstHint')[0],
	)
	const breadcrumbConfig = createMemo(
		() =>
			propsFor<SunburstBreadcrumbProps>(props.table, 'sunburstBreadcrumb')[0],
	)

	const {
		hoverStore,
		hoveredArc,
		isHoverControlled,
		liveHoveredArc,
		setHoveredArcIndex,
	} = useHoverState(
		() => model().arcs,
		() => props.hoveredIndex,
		() => props.onHoverChange,
	)

	const stageBox = createResizeBox(() => stage, {
		height: untrack(size),
		width: untrack(size),
	})
	// bklit draws in a size-unit viewBox, so padding and pop distance shrink with the rendered width.
	const unit = createMemo(() =>
		stageBox().width > 0 ? stageBox().width / size() : 1,
	)
	const growPadding = createMemo(
		() =>
			(props.padding ??
				defaultSunburstGrowPadding(model().maxDepth, size(), hoverPop())) *
			unit(),
	)
	const popPx = createMemo(() => hoverPop() * unit())
	const sweepMs = createMemo(() => sweepMsOf(props.enterTransition?.duration))

	const registry = new Map<
		string,
		ChartPoint<SunburstNativeNode, number, number>
	>()
	const pushes = new Map<string, SectorPush>()
	const trail: SectorTrail = new Map()
	const controller = createChartCursor<number, number>()
	let interaction: ChartInteractionController<
		SunburstDatum,
		number,
		number
	> | null = null
	let centerPoint: { readonly x: number; readonly y: number } | null = null
	let scene: ChartScene<SunburstDatum, number, number> | null = null

	useTapFocus(hostRef, () => erase(interaction), { mode: 'press' })
	const holdFocus = useKeyboardFocusHold(hostRef, () => erase(interaction))

	// The arcs of the last hover path written to the host (`data-bk-path`), for the zoom's snap.
	const hoverPathRef: { current: readonly number[] } = { current: [] }
	const { handFocusOver, isZoomable, noteSource, selectZoom, zoomTo } =
		useSunburstZoom({
			arcById,
			focus,
			focusId,
			holdFocus,
			host: () => host,
			hoverPathRef,
			isFocusControlled,
			model,
			onFocusChange: () => props.onFocusChange,
			setHoveredArcIndex,
			setInternalFocusId,
		})

	const movingRef = { current: false }
	usePointerHold({
		getInteraction: () => interaction,
		host: () => host,
		isZoomable,
		movingRef,
	})

	const { hostVars, introAtRef, introRef, settled } = useSunburstIntro(
		() => model().arcs,
		enterStaggerScale,
		sweepMs,
		playKey,
	)

	// One feed and layer per chart size: the layer's composition must be a stable object across definition rebuilds (a changed renderer remounts it).
	const feed = createMemo(() => createSectorFeed(size()))
	const sectorRenderer = createMemo(() =>
		createSectorLayer(feed(), introAtRef, introRef),
	)
	createEffect(feed, (currentFeed) => {
		currentFeed.onPainted = (): void => {
			reapplyPush(host ?? null)
		}
		return (): void => {
			currentFeed.onPainted = null
		}
	})

	const definition = createMemo(() => {
		const m = model()
		const f = focus()
		if (f === undefined || m.maxDepth === 0) {
			return null
		}
		const arcsMap = arcById()
		const segs = segmentMap()
		const fillOf = (nodeId: string): string => {
			const arc = arcsMap.get(nodeId)
			if (arc === undefined) {
				return sunburstCssVars.slice1
			}
			const override = segs.get(arc.arcIndex)
			const base = override?.fill ?? override?.color ?? arcColor(arc)
			return withAlpha(
				base,
				override?.fillOpacity ?? opacityForRelativeDepth(arc.depth - f.depth),
			)
		}
		return buildDefinition({
			center: () => centerPoint,
			controlled: isHoverControlled(),
			controller,
			enterStaggerScale: enterStaggerScale(),
			feed: feed(),
			fillOf,
			focus: f,
			hasCenter: hasCenter(),
			hoverPop: popPx(),
			hoveredId: () => {
				const index = hoverStore.getIndex()
				return index === null
					? null
					: (hoverStore.arcs.current[index]?.id ?? null)
			},
			introAt: () => introAtRef.current,
			isIntro: () => introRef.current,
			labels: labelsConfig(),
			model: m,
			moving: () => movingRef.current,
			noteSource,
			padding: growPadding(),
			pushes,
			registry,
			scene: () => scene,
			sectorRenderer: sectorRenderer(),
			sweepMs: sweepMs(),
			trail,
		})
	})

	useControlledCursor(
		controller,
		registry,
		() => hoveredArc()?.id ?? null,
		isHoverControlled,
		definition,
	)
	useHoverGrow({
		arcs: () => model().arcs,
		definition,
		focusDepth: () => focus()?.depth ?? 0,
		host: () => host,
		hoverPathRef,
		hoverPop: popPx,
		hoverStore,
		maxDepth: () => model().maxDepth,
		pushes,
	})

	const onRender = (context: {
		readonly interaction: unknown
		readonly scene: ChartScene<SunburstDatum, number, number>
	}): void => {
		interaction = erase(context.interaction)
		scene = context.scene
		centerPoint = {
			x: context.scene.chart.x + context.scene.chart.width / 2,
			y: context.scene.chart.y + context.scene.chart.height / 2,
		}
		handFocusOver(context.scene)
	}

	const onChartFocus = (
		point: ChartPoint<SunburstDatum, number, number> | null,
	): void => {
		holdFocus(erase(point))
		if (host) {
			if (isHub(point?.datum)) {
				raiseAttribute(host, 'data-bk-hub')
			} else {
				clearAttribute(host, 'data-bk-hub')
			}
		}
		setHoveredArcIndex(hoveredIndexOf(point?.datum, untrack(arcById)))
	}

	const hostStyle = createMemo((): JSX.CSSProperties => ({
		'max-width': '100%',
		width: `${size()}px`,
		...hostVars(),
		...cssOf(props.style),
	}))
	const stageStyle = createMemo((): JSX.CSSProperties => ({
		'aspect-ratio': '1 / 1',
		'max-width': `${size()}px`,
		...(props.overlay ? { position: 'relative' } : {}),
	}))

	const breadcrumbItems = createMemo(() => {
		const f = focus()
		const m = model()
		return f
			? buildSunburstBreadcrumbItems(props.data.name, f, m.focusById, m.rootId)
			: []
	})

	const replay = createMemo(() => ({ key: playKey() }), {
		equals: (a, b) => a.key === b.key,
	})
	const look = chartLook()
	const createChartState = (): SunburstChartState => {
		const hoveredArcIndex = useOverlayStore({
			get: hoverStore.getIndex,
			subscribe: hoverStore.subscribe,
		})
		return {
			data: () => props.data,
			arcs: () => model().arcs,
			focusById: () => model().focusById,
			rootId: () => model().rootId,
			maxDepth: () => model().maxDepth,
			size,
			focus,
			focusId,
			zoomTo,
			hoveredArcIndex,
			hoveredArc: () => {
				const idx = hoveredArcIndex()
				return idx === null ? null : (model().arcs[idx] ?? null)
			},
			setHoveredArcIndex,
			setHoveredArc: (arc) => {
				setHoveredArcIndex(arc ? arc.arcIndex : null)
			},
			host: () => host,
		}
	}

	return (
		<Show when={focus()}>
			{(currentFocus) => (
				<div
					class={joinClasses(look.class, props.class)}
					data-bk-intro={settled() ? undefined : ''}
					ref={(el) => {
						host = el
					}}
					style={hostStyle()}
				>
					<Show when={breadcrumbConfig()}>
						{(cfg) => (
							<SunburstBreadcrumb
								class={cfg().class}
								items={breadcrumbItems()}
								render={cfg().render}
								zoomTo={zoomTo}
							/>
						)}
					</Show>
					<div
						class="bk-sb-stage"
						ref={(el) => {
							stage = el
						}}
						style={stageStyle()}
					>
						<Show when={definition()}>
							{(def) => (
								<Show when={replay()} keyed>
									{(_replay) => {
										alignEntrance(
											() => host,
											SUNBURST_ENTRANCE_ORIGINS,
											introAtRef,
											true,
										)
										return (
											<Chart
												ariaDescription={
													props.ariaDescription ?? DEFAULT_ARIA_DESCRIPTION
												}
												ariaLabel={
													props.ariaLabel ??
													`Sunburst chart of ${props.data.name}`
												}
												aspectRatio={1}
												definition={erase(def())}
												onFocusChange={erase(onChartFocus)}
												onRender={erase(onRender)}
												onSelect={erase(selectZoom)}
												renderer={RENDERER}
											/>
										)
									}}
								</Show>
							)}
						</Show>
						<Show when={props.overlay} keyed>
							{(renderOverlay) => renderOverlay(createChartState())}
						</Show>
					</div>
					<Show when={hintConfig()}>
						{(cfg) => (
							<SunburstHint
								class={cfg().class}
								focus={currentFocus()}
								hoveredArc={liveHoveredArc()}
								render={cfg().render}
							/>
						)}
					</Show>
				</div>
			)}
		</Show>
	)
}
