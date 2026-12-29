// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-pill.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

const HIDDEN_SVG_STYLE: JSX.CSSProperties = { position: 'absolute' }
const FLOOD_STYLE: JSX.CSSProperties = {
	'flood-color': 'var(--chart-date-pill-background)',
}

/** The date pill's merged-edge filter (chart.css): dilate, erode and blur the label plates into one rounded shape. */
export function LivePillFilter(): JSX.Element {
	return (
		<svg aria-hidden="true" width="0" height="0" style={HIDDEN_SVG_STYLE}>
			<filter
				id="gc-live-pill"
				x="-60%"
				y="-400%"
				width="220%"
				height="900%"
				color-interpolation-filters="sRGB"
			>
				<feMorphology
					operator="dilate"
					radius="14 0"
					in="SourceGraphic"
					result="d"
				/>
				<feMorphology operator="erode" radius="8 0" in="d" result="c" />
				<feGaussianBlur stdDeviation="8" in="c" result="b" />
				<feComponentTransfer in="b" result="t">
					<feFuncA type="linear" slope="16" intercept="-7.2" />
				</feComponentTransfer>
				<feFlood style={FLOOD_STYLE} result="f" />
				<feComposite in="f" in2="t" operator="in" />
			</filter>
		</svg>
	)
}
