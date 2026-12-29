import {
	brand,
	colors,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	Slider,
	SliderControl,
	SliderIndicator,
	SliderThumb,
	SliderTrack,
	SliderValue,
} from '@ui-sdk/solid/slider'
import { createSignal, For } from 'solid-js'

const fareBuckets = [
	3, 6, 11, 18, 26, 31, 28, 34, 30, 24, 21, 17, 19, 14, 11, 9, 8, 6, 7, 5, 4, 3,
	4, 2, 2, 1, 1, 1,
]
const fareMin = 100
const fareStep = 50
const fareMax = fareMin + fareBuckets.length * fareStep
const peak = Math.max(...fareBuckets)
const total = fareBuckets.reduce((sum, count) => sum + count, 0)

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 262,
	},
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
	},
	label: { fontSize: typography.fontSize4, color: colors.mutedForeground },
	value: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
	},
	hist: {
		display: 'flex',
		alignItems: 'flex-end',
		gap: 2,
		height: 64,
	},
	bar: {
		flex: 1,
		minHeight: 2,
		borderRadius: '2px 2px 0 0',
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.foreground} 22%, transparent)`,
			':is([data-in])': brand.accent,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.fastDuration,
	},
	height: (percent: string) => ({ height: percent }),
	// An expressive block (docs/sink-porting.md#components), upstream's own
	// slider on UI SDK's parts: an accent range framed by ring
	// thumbs, the same accent that lights the histogram above it.
	control: { marginTop: -10, paddingBlock: 9, cursor: 'pointer' },
	track: {
		position: 'relative',
		height: 4,
		borderRadius: 2,
		backgroundColor: `color-mix(in oklab, ${colors.foreground} 24%, transparent)`,
	},
	fill: { height: '100%', borderRadius: 2, backgroundColor: brand.accent },
	thumb: {
		width: 20,
		height: 20,
		boxSizing: 'border-box',
		borderWidth: 3,
		borderStyle: 'solid',
		borderColor: brand.accent,
		borderRadius: '50%',
		backgroundColor: colors.background,
		transitionProperty: 'scale',
		transitionDuration: motion.fastDuration,
		scale: { default: null, ':is([data-dragging])': 1.15 },
		outline: {
			default: null,
			':has(:focus-visible)': `2px solid ${colors.foreground}`,
		},
		outlineOffset: 3,
	},
	count: {
		margin: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
})

/** Two thumbs frame the fares; the histogram lights the buckets inside. */
export default function FareRange() {
	const [range, setRange] = createSignal([300, 850])
	const inRange = (index: number) => {
		const price = fareMin + index * fareStep
		return price >= range()[0] && price < range()[1]
	}
	const shown = () =>
		fareBuckets.reduce(
			(sum, count, index) => sum + (inRange(index) ? count : 0),
			0,
		)
	return (
		<Slider
			{...stylex.attrs(s.root)}
			aria-label="Fare per person"
			value={range()}
			onValueChange={(value) => {
				setRange(value as number[])
			}}
			min={fareMin}
			max={fareMax}
			step={fareStep}
			minStepsBetweenThumbs={2}
			format={{
				style: 'currency',
				currency: 'USD',
				maximumFractionDigits: 0,
			}}
			locale="en-US"
		>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.label)}>Fare per person</span>
				<SliderValue {...stylex.attrs(s.value)} />
			</div>
			<div {...stylex.attrs(s.hist)} aria-hidden="true">
				<For each={fareBuckets}>
					{(count, index) => (
						<i
							{...stylex.attrs(s.bar, s.height(`${(count / peak) * 100}%`))}
							data-in={inRange(index()) ? '' : undefined}
						/>
					)}
				</For>
			</div>
			<SliderControl {...stylex.attrs(s.control)}>
				<SliderTrack {...stylex.attrs(s.track)}>
					<SliderIndicator {...stylex.attrs(s.fill)} />
					<SliderThumb
						index={0}
						aria-label="Lowest fare"
						{...stylex.attrs(s.thumb)}
					/>
					<SliderThumb
						index={1}
						aria-label="Highest fare"
						{...stylex.attrs(s.thumb)}
					/>
				</SliderTrack>
			</SliderControl>
			<p {...stylex.attrs(s.count)} aria-live="polite">
				{shown()} of {total} flights in range
			</p>
		</Slider>
	)
}
