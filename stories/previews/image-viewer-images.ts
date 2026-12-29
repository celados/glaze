// Story pictures: generated SVG scenes as data: URIs, so stories and tests
// never depend on the network. Sizes differ on purpose (landscape, portrait,
// square) to exercise the thumbnail crop and the stage's aspect ratio.

type Scene = {
	title: string
	width: number
	height: number
	sky: [string, string]
	sun: string
	hills: [string, string]
}

const scenes: Scene[] = [
	{
		title: 'Dune at dusk',
		width: 1600,
		height: 1000,
		sky: ['#1e1b4b', '#f97316'],
		sun: '#fde68a',
		hills: ['#7c2d12', '#431407'],
	},
	{
		title: 'Alpine lake',
		width: 1000,
		height: 1400,
		sky: ['#0c4a6e', '#bae6fd'],
		sun: '#ffffff',
		hills: ['#14532d', '#052e16'],
	},
	{
		title: 'Quiet harbor',
		width: 1200,
		height: 1200,
		sky: ['#134e4a', '#99f6e4'],
		sun: '#fef9c3',
		hills: ['#155e75', '#083344'],
	},
	{
		title: 'Orchard morning',
		width: 1600,
		height: 1000,
		sky: ['#831843', '#fda4af'],
		sun: '#ffedd5',
		hills: ['#4d7c0f', '#1a2e05'],
	},
	{
		title: 'Night market',
		width: 1000,
		height: 1400,
		sky: ['#020617', '#4338ca'],
		sun: '#e0e7ff',
		hills: ['#312e81', '#1e1b4b'],
	},
	{
		title: 'Salt flats',
		width: 1400,
		height: 1000,
		sky: ['#44403c', '#fef3c7'],
		sun: '#ffffff',
		hills: ['#a8a29e', '#57534e'],
	},
]

function scene(item: Scene, index: number) {
	const { width: w, height: h } = item
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${item.sky[0]}"/><stop offset="1" stop-color="${item.sky[1]}"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#s)"/>
<circle cx="${w * (0.3 + (index % 3) * 0.2)}" cy="${h * 0.42}" r="${Math.min(w, h) * 0.11}" fill="${item.sun}" opacity="0.92"/>
<path d="M0 ${h * 0.68} Q ${w * 0.25} ${h * 0.52} ${w * 0.5} ${h * 0.66} T ${w} ${h * 0.6} V ${h} H0Z" fill="${item.hills[0]}"/>
<path d="M0 ${h * 0.82} Q ${w * 0.3} ${h * 0.7} ${w * 0.6} ${h * 0.8} T ${w} ${h * 0.76} V ${h} H0Z" fill="${item.hills[1]}"/>
<g stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" fill="none"><path d="M${w * 0.08} ${h * 0.08} H${w * 0.2}M${w * 0.08} ${h * 0.08} V${h * 0.16}"/><path d="M${w * 0.92} ${h * 0.92} H${w * 0.8}M${w * 0.92} ${h * 0.92} V${h * 0.84}"/></g>
<text x="${w * 0.08}" y="${h * 0.95}" font-family="Inter, system-ui, sans-serif" font-size="${Math.min(w, h) * 0.04}" fill="#ffffff" fill-opacity="0.8">${String(index + 1).padStart(2, '0')} — ${item.title}</text>
</svg>`
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const viewerImages = scenes.map((item, index) => ({
	src: scene(item, index),
	alt: item.title,
	width: item.width,
	height: item.height,
	caption: `${String(index + 1).padStart(2, '0')} / ${item.title}`,
}))
