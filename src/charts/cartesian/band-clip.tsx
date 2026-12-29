// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/band-clip.tsx at 9bdabac.
// Owned clipPath the hover highlight paths are clipped by; band-spring.ts moves its rect per frame (no host var, so no restyle).
// Measured on composed (interleaved prod A/B): the glide costs about 1.3 ms per move, all of it painting the clipped highlight paths each frame (hiding them removes it; a WAAPI geometry spring,
// a tighter clip rect and will-change on the paths all measured as noise). The highlights are renderer-owned marks, so they cannot be moved to a composited layer.
const HOST_STYLE = {
	height: '0px',
	overflow: 'hidden',
	position: 'absolute',
	width: '0px',
} as const

export const HighlightBandClip = (props: { readonly id: string }) => (
	<svg aria-hidden="true" height={0} style={HOST_STYLE} width={0}>
		<defs>
			<clipPath clipPathUnits="userSpaceOnUse" id={props.id}>
				<rect data-gc-band="" height={20000} width={0} x={0} y={-10000} />
			</clipPath>
		</defs>
	</svg>
)
