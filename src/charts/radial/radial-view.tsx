import { For } from 'solid-js'

import type { RadialLayer } from './radial-props'

import {
	polarToCartesian,
	radialArcPath,
	radialTimeOf,
	radialValueTicks,
} from './radial-geometry'
import {
	radialBars,
	radialDots,
	radialSeriesMarks,
	type RadialMark,
	type RadialScene,
} from './radial-scene'

const guide = 'var(--chart-indicator-color)'
const labelColor = 'var(--chart-label)'
const baseline = 'var(--chart-grid)'
const monthFormat = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	timeZone: 'UTC',
})
const numberFormat = new Intl.NumberFormat('en-US', {
	maximumFractionDigits: 1,
})
const compactFormat = new Intl.NumberFormat('en-US', {
	notation: 'compact',
	maximumFractionDigits: 1,
})

export function radialFormat(
	value: number,
	format: 'compact' | 'number' | 'percent' | 'temperature' = 'number',
) {
	if (format === 'compact') return compactFormat.format(value)
	if (format === 'temperature') return numberFormat.format(value) + '°F'
	if (format === 'percent') return numberFormat.format(value) + '%'
	return numberFormat.format(value)
}

function axisLayer(
	scene: RadialScene,
	layer: Extract<RadialLayer, { kind: 'axis' }>['props'],
) {
	const { span, start, end, radius, count, props } = scene
	const mode = props.angleType ?? 'clock'
	const axisLabelRadius = radius * scene.layout.axisLabel
	const labelSize = Math.min(18, Math.max(10, radius * 0.045))
	const majorStep = Math.max(1, Math.round(count / (mode === 'clock' ? 4 : 12)))
	const tickStep = Math.max(1, Math.trunc(layer.tickStep ?? 1))
	const tickLabels =
		mode === 'clock'
			? [0, 6, 12, 18].map((hour) => ({
					angle: start + span * (hour / 24),
					text: String(hour).padStart(2, '0'),
				}))
			: props.data.flatMap((_, index) => {
					if (mode !== 'time')
						return [{ angle: scene.binAngle(index), text: scene.label(index) }]
					const key = props.xDataKey ?? 'time'
					const time = radialTimeOf(props.data[index]?.[key])
					const previous = radialTimeOf(props.data[index - 1]?.[key])
					if (time === null) return []
					if (
						previous !== null &&
						new Date(time).getUTCMonth() === new Date(previous).getUTCMonth()
					)
						return []
					return [
						{ angle: scene.binAngle(index), text: monthFormat.format(time) },
					]
				})
	const valueTicks =
		typeof layer.valueTicks === 'number'
			? radialValueTicks(scene.domain, layer.valueTicks)
			: (layer.valueTicks ??
				(props.maxValue === undefined ? [] : radialValueTicks(scene.domain, 5)))

	return (
		<g data-radial-layer={'axis'}>
			{layer.showCircle !== false && (
				<path
					{...{
						d: radialArcPath(radius * scene.layout.center, start, end),
						fill: 'none',
						stroke: baseline,
						'stroke-width': '1',
					}}
				></path>
			)}
			{layer.showTicks !== false &&
				!scene.angular &&
				Array.from({ length: Math.ceil(count / tickStep) }, (_, index) => {
					const tick = index * tickStep
					const angle = scene.binStart(tick)
					const major = tick % majorStep === 0
					const inner = polarToCartesian(angle, radius * scene.layout.tickInner)
					const outer = polarToCartesian(
						angle,
						radius *
							(major
								? scene.layout.tickMajorOuter
								: scene.layout.tickMinorOuter),
					)
					return (
						<line
							{...{
								x1: String(inner.x),
								y1: String(inner.y),
								x2: String(outer.x),
								y2: String(outer.y),
								stroke: labelColor,
								'stroke-width': '1',
								'stroke-opacity': major ? '0.6' : '0.34',
							}}
						></line>
					)
				})}
			{!scene.angular &&
				tickLabels.map((input) => {
					const { angle, text } = input
					const p = polarToCartesian(angle, axisLabelRadius)
					const degrees = (angle * 180) / Math.PI
					const transform =
						layer.labelOrientation === 'radial'
							? `rotate(${degrees + (p.x < 0 ? 90 : -90)} ${p.x} ${p.y})`
							: layer.labelOrientation === 'tangential'
								? `rotate(${degrees + (p.y > 0 ? 180 : 0)} ${p.x} ${p.y})`
								: undefined
					return (
						<text
							{...{
								x: String(p.x),
								y: String(p.y),
								fill: labelColor,
								'font-size': String(labelSize),
								'text-anchor': 'middle',
								'dominant-baseline': 'middle',
								transform,
							}}
						>
							{text}
						</text>
					)
				})}
			<For each={valueTicks}>
				{(value) => {
					const angle = scene.angular ? scene.valueToAngle(value) : scene.start
					const ring = scene.angular ? scene.outer : scene.valueScale(value)
					const p = polarToCartesian(angle, ring + 10)
					const line = polarToCartesian(angle, scene.inner)
					const tip = polarToCartesian(angle, ring)
					return (
						<g>
							{scene.angular ? (
								<line
									{...{
										x1: String(line.x),
										y1: String(line.y),
										x2: String(tip.x),
										y2: String(tip.y),
										stroke: baseline,
										'stroke-width': '1',
									}}
								></line>
							) : (
								<path
									{...{
										d: radialArcPath(ring, start, end),
										fill: 'none',
										stroke: baseline,
										'stroke-width': '1',
										'stroke-dasharray': '2 3',
									}}
								></path>
							)}
							{
								<text
									{...{
										x: String(p.x),
										y: String(p.y),
										fill: labelColor,
										'font-size': String(labelSize),
										'text-anchor': 'middle',
										'dominant-baseline': 'middle',
									}}
								>
									{radialFormat(value, layer.valueTickFormat)}
								</text>
							}
						</g>
					)
				}}
			</For>
		</g>
	)
}

function radialMark(item: RadialMark, paint: string) {
	const attrs = {
		'data-radial-mark': '',
		'data-radial-bin': item.bin === undefined ? undefined : String(item.bin),
		'data-radial-series-mark':
			item.series === undefined ? undefined : String(item.series),
		'data-radial-opacity': String(item.opacity),
		opacity: String(item.opacity),
	}
	if (item.kind === 'cursor')
		return (
			<circle
				{...{
					'aria-hidden': 'true',
					'data-radial-cursor': JSON.stringify(item.radii),
					r: '3.5',
					fill: item.color,
					opacity: '0',
					stroke: 'var(--chart-background)',
					'stroke-width': '1.5',
				}}
			></circle>
		)
	if (item.kind === 'dot' && item.key === 'current')
		return (
			<g {...{ 'data-radial-now': '', 'aria-hidden': 'true' }}>
				{
					<circle
						class={'gc-radial-ping'}
						{...{
							cx: String(item.x),
							cy: String(item.y),
							r: String(item.r * 1.6),
							fill: item.color,
							opacity: '0.25',
						}}
					></circle>
				}
				{
					<circle
						{...{
							...attrs,
							cx: String(item.x),
							cy: String(item.y),
							r: String(item.r),
							fill: item.color,
						}}
					></circle>
				}
			</g>
		)
	if (item.kind === 'dot')
		return (
			<circle
				{...{
					...attrs,
					cx: String(item.x),
					cy: String(item.y),
					r: String(item.r),
					fill:
						item.pattern === undefined
							? item.color
							: `url(#${paint}-${item.series ?? 'ghost'})`,
					stroke:
						item.pattern === undefined
							? undefined
							: (item.pattern.stroke ?? item.color),
					'stroke-width': item.pattern === undefined ? undefined : '1',
					'data-radial-pattern': item.pattern === undefined ? undefined : '',
				}}
			></circle>
		)
	if (item.kind === 'label')
		return (
			<text
				{...{
					x: String(item.x),
					y: String(item.y),
					fill: item.color,
					opacity: String(item.opacity),
					'font-size': '11',
					'text-anchor': 'middle',
					'dominant-baseline': 'middle',
				}}
			>
				{item.text}
			</text>
		)
	return (
		<path
			{...{
				...attrs,
				d: item.d,
				fill: item.color,
				stroke: item.stroke,
				'stroke-width':
					item.strokeWidth === undefined ? undefined : String(item.strokeWidth),
				'stroke-dasharray': item.dash,
				'stroke-linecap': 'round',
			}}
		></path>
	)
}

function scrubberLayer(
	scene: RadialScene,
	layer: Extract<RadialLayer, { kind: 'scrubber' }>['props'],
	initialAngle: number,
	id: string,
) {
	const inner = scene.radius * scene.layout.tickInner
	const outer = scene.radius * scene.layout.scrubberOuter
	const gradientId = 'radial-scrubber-' + id
	const color = layer.color ?? guide
	return (
		<g
			data-radial-scrubber={''}
			{...{
				transform: `rotate(${(initialAngle * 180) / Math.PI})`,
				'aria-hidden': 'true',
			}}
		>
			{layer.variant === 'gradient' && (
				<defs>
					{
						<linearGradient
							{...{ id: gradientId, x1: '0', x2: '0', y1: '1', y2: '0' }}
						>
							{
								<stop
									{...{
										offset: '0%',
										'stop-color': color,
										'stop-opacity': '0',
									}}
								></stop>
							}
							{
								<stop
									{...{
										offset: '100%',
										'stop-color': color,
										'stop-opacity': '1',
									}}
								></stop>
							}
						</linearGradient>
					}
				</defs>
			)}
			{layer.variant === 'gradient' ? (
				<rect
					{...{
						x: '-1',
						y: String(-outer),
						width: '2',
						height: String(outer - inner),
						fill: `url(#${gradientId})`,
					}}
				></rect>
			) : (
				<line
					{...{
						x1: '0',
						x2: '0',
						y1: String(-inner),
						y2: String(-outer),
						stroke: color,
						'stroke-width': '1.5',
						'stroke-dasharray': layer.variant === 'dashed' ? '3 4' : undefined,
					}}
				></line>
			)}
			{layer.variant !== 'gradient' && layer.variant !== 'dashed' && (
				<circle
					{...{ cx: '0', cy: String(-outer), r: '3', fill: color }}
				></circle>
			)}
		</g>
	)
}

function layers(marks: ReadonlyArray<RadialMark>, id: string) {
	const patterned = new Map<string, Extract<RadialMark, { kind: 'dot' }>>()
	const groups = new Map<number | undefined, RadialMark[]>()
	for (const mark of marks) {
		const items = groups.get(mark.bin) ?? []
		items.push(mark)
		groups.set(mark.bin, items)
		if (mark.kind === 'dot' && mark.pattern !== undefined)
			patterned.set(String(mark.series ?? 'ghost'), mark)
	}
	return [
		patterned.size > 0 && (
			<defs>
				<For each={[...patterned]}>
					{(input) => {
						const [key, mark] = input
						const options = mark.pattern
						const up = 'M-.2,.2L.2,-.2M-.1,1.1L1.1,-.1M.8,1.2L1.2,.8'
						const down = 'M-.2,.8L.2,1.2M-.1,-.1L1.1,1.1M.8,-.2L1.2,.2'
						return (
							<pattern
								{...{
									id: id + '-' + key,
									width: '1',
									height: '1',
									patternUnits: 'objectBoundingBox',
									patternContentUnits: 'objectBoundingBox',
								}}
							>
								{options?.preset === 'dots' ? (
									<circle
										{...{ cx: '.5', cy: '.5', r: '.2', fill: mark.color }}
									></circle>
								) : (
									<path
										{...{
											d:
												options?.preset === 'diagonal-down'
													? down
													: options?.preset === 'cross'
														? up + down
														: up,
											stroke: mark.color,
											fill: 'none',
											'stroke-width': String(
												(options?.strokeWidth ?? 1) / Math.max(1, mark.r * 2),
											),
										}}
									></path>
								)}
							</pattern>
						)
					}}
				</For>
			</defs>
		),
		...[...groups].map((input) => {
			const [bin, items] = input
			return (
				<g
					{...{
						'data-radial-enter-bin':
							bin === undefined ? undefined : String(bin),
					}}
				>
					<For each={items}>{(mark) => radialMark(mark, id)}</For>
				</g>
			)
		}),
	]
}

/** Draw a scene snapshot while retaining the interactive SVG host. */
export function renderRadialLayers(
	scene: RadialScene,
	definitions: readonly RadialLayer[],
	id: string,
	initialAngle: number,
) {
	const key = Array.from(id, (char) => char.codePointAt(0)?.toString(16)).join(
		'-',
	)
	return definitions.map((layer, index) => {
		switch (layer.kind) {
			case 'axis':
				return axisLayer(scene, layer.props)
			case 'scrubber':
				return scrubberLayer(scene, layer.props, initialAngle, key)
			default: {
				const marks =
					layer.kind === 'dot-bar'
						? radialDots(scene, layer.props)
						: layer.kind === 'bar' || layer.kind === 'ring-bar'
							? radialBars(scene, layer.props, layer.kind === 'ring-bar')
							: radialSeriesMarks(scene, layer)
				const faded =
					'fadedOpacity' in layer.props ? layer.props.fadedOpacity : undefined
				return (
					<g
						{...{
							'data-radial-layer': layer.kind,
							'data-radial-faded':
								faded === undefined ? undefined : String(faded),
						}}
					>
						{layers(marks, `radial-pattern-${key}-${index}`)}
					</g>
				)
			}
		}
	})
}
