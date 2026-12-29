import * as stylex from '@stylexjs/stylex'

import { ImageViewer } from '~/patterns/effects/image-viewer'

const s = stylex.create({ root: { width: '100%', maxWidth: 560 } })

// Generated pictures so the example needs no network: a sky, a sun, a hill.
const scene = (
	width: number,
	height: number,
	sky: [string, string],
	hill: string,
) =>
	`data:image/svg+xml;utf8,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="${width * 0.3}" cy="${height * 0.35}" r="${height * 0.09}" fill="#fdf2c8"/><path d="M0 ${height * 0.7} Q${width * 0.4} ${height * 0.5} ${width} ${height * 0.68} V${height} H0Z" fill="${hill}"/></svg>`,
	)}`

const images = [
	{
		src: scene(1600, 1000, ['#2b2350', '#c2602a'], '#4a1d10'),
		alt: 'Dune at dusk',
		width: 1600,
		height: 1000,
	},
	{
		src: scene(1000, 1400, ['#1d4f7a', '#8ec0dc'], '#1a5733'),
		alt: 'Alpine lake',
		width: 1000,
		height: 1400,
	},
	{
		src: scene(1200, 1200, ['#14524d', '#6fc4b5'], '#0e3a4d'),
		alt: 'Quiet harbor',
		width: 1200,
		height: 1200,
	},
]

export default function ImageViewerBasic() {
	return (
		<div {...stylex.props(s.root)}>
			<ImageViewer images={images} label="Landscapes" />
		</div>
	)
}
