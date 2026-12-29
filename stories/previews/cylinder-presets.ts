import type { ShaderBackgroundVariant } from '../../patterns/effects/shader-background'
export const CYLINDER_SLIDES: {
	variant: ShaderBackgroundVariant
	props: Record<string, unknown>
}[] = [
	{
		variant: 'dithering',
		props: { colorBack: '#1a1030', colorFront: '#b98cff', speed: 0.3 },
	},
	{
		variant: 'metaballs',
		props: {
			colors: ['#e8e8ef', '#8a8a9a', '#1a1a22'],
			colorBack: '#c9b9a8',
			speed: 0.4,
		},
	},
	{
		variant: 'warp',
		props: { colors: ['#c8ff00', '#3a5a00', '#c8ff00', '#88bb00'], speed: 0.4 },
	},
	{
		variant: 'god-rays',
		props: { colors: ['#6a7bff', '#00114d'], colorBack: '#000000', speed: 0.5 },
	},
	{
		variant: 'swirl',
		props: {
			colorBack: '#1a0000',
			colors: ['#ffd1a8', '#ff6a3d', '#b31a57'],
			speed: 0.3,
		},
	},
	{
		variant: 'mesh-gradient',
		props: { colors: ['#e0eaff', '#241d9a', '#f75092', '#9f50d3'], speed: 0.3 },
	},
	{
		variant: 'voronoi',
		props: { colors: ['#ff8247', '#ffe53d'], speed: 0.3 },
	},
	{
		variant: 'neuro-noise',
		props: {
			colorFront: '#ffffff',
			colorMid: '#47a6ff',
			colorBack: '#000000',
			speed: 0.4,
		},
	},
]
