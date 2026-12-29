import { renderToString } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createComponent } from 'solid-js'
import { describe, expect, test } from 'vitest'

// Every source module a consumer can render.
const modules = import.meta.glob<Record<string, unknown>>([
	'../../src/components/**/*.tsx',
])
// Patterns are copy-in source; an application that renders one on the server
// needs it to stay SSR-safe.
const patterns = import.meta.glob<Record<string, unknown>>([
	'../../patterns/**/*.tsx',
])

const render = (component: (props: object) => unknown, props: object = {}) =>
	renderToString(() => createComponent(component as never, props as never))

// Components that read a media query while rendering, plus
// the ActionSwap family. They must render, not merely avoid a ReferenceError.
const items = [
	{ id: 'send', label: 'Send' },
	{ id: 'sent', label: 'Sent' },
]
const curated: [string, string, object][] = [
	[
		'patterns/effects/action-swap/index',
		'ActionSwapText',
		{ value: 'send', children: 'Send' },
	],
	[
		'patterns/effects/action-swap/index',
		'ActionSwapText',
		{ children: 'Send', animation: 'cascade' },
	],
	['patterns/effects/action-swap/index', 'ActionSwapButton', { items }],
	['patterns/effects/action-swap/index', 'ActionSwapIcon', { children: 'x' }],
	[
		'patterns/effects/action-swap-blur/index',
		'ActionSwapBlurText',
		{ children: 'Send' },
	],
	[
		'patterns/effects/action-swap-blur/index',
		'ActionSwapBlurButton',
		{ items },
	],
	[
		'patterns/effects/action-swap-cascade/index',
		'ActionSwapCascadeText',
		{ children: 'Send' },
	],
	[
		'patterns/effects/action-swap-roll/index',
		'ActionSwapRollText',
		{ children: 'Send' },
	],
	['patterns/agents/loading-states', 'ReasoningText', {}],
	[
		'patterns/effects/smooth-scroll/index',
		'SmoothScroll',
		{ children: 'content' },
	],
]

describe('solid server render', () => {
	for (const [file, name, props] of curated)
		test(`${name} renders ${JSON.stringify(props)}`, async () => {
			const load = file.startsWith('patterns/')
				? patterns[`../../${file}.tsx`]
				: modules[`../../src/components/${file}.tsx`]
			const module = await load()
			expect(render(module[name] as never, props)).toBeTruthy()
		})

	// Number motion is DOM-controller driven, so the server
	// must emit the settled value itself rather than an empty element.
	for (const [name, props, text] of [
		['DigitSwap', { value: '$12' }, '$12'],
		['AnimatedNumber', { value: 129480 }, (129480).toLocaleString()],
		[
			'NumberTicker',
			{ value: 1234, prefix: '$', suffix: '/mo', locale: true },
			`$${(1234).toLocaleString()}/mo`,
		],
	] as const)
		test(`${name} server output contains its value`, async () => {
			const module =
				await patterns['../../patterns/effects/text-motion/index.tsx']()
			expect(render(module[name] as never, props)).toContain(text)
		})

	test('discovers the component modules', () => {
		expect(Object.keys(modules).length).toBeGreaterThan(20)
	})

	// Rendering with empty props legitimately throws for components that need
	// props or a provider. A ReferenceError never does: it is a browser global
	// read during render (matchMedia, window, document), which breaks SSR.
	for (const [path, load] of Object.entries({ ...modules, ...patterns })) {
		const id = path.replace('../../src/components/', '').replace('../../', '')
		test(id, async () => {
			const exports = await load()
			for (const [name, value] of Object.entries(exports)) {
				if (typeof value !== 'function' || !/^[A-Z]/.test(name)) continue
				try {
					render(value as (props: object) => unknown)
				} catch (error) {
					if (error instanceof ReferenceError)
						throw new Error(`${name} threw during SSR: ${error.message}`, {
							cause: error,
						})
				}
			}
		})
	}
})

// Parts that learn their siblings from resolved children (a CardImage, a
// CardAction, a BannerDescription) render on the server, where there is no
// `Element` global.
test('Card and Banner server-render with their parts', async () => {
	const { Card, CardAction, CardGroup, CardHeader, CardImage, CardTitle } =
		await import('../../src/components/card')
	const { Banner, BannerDescription, BannerTitle } =
		await import('../../src/components/banner')
	const html = renderToString(() => (
		<>
			<CardGroup orientation="inline">
				<Card>
					<CardImage src="/cover.png" alt="Cover" />
					<CardHeader>
						<CardTitle>Plan</CardTitle>
						<CardAction>Edit</CardAction>
					</CardHeader>
				</Card>
			</CardGroup>
			<Banner>
				<BannerTitle>Saved</BannerTitle>
				<BannerDescription>All changes are stored.</BannerDescription>
			</Banner>
		</>
	))
	expect(html).toContain('data-slot="card-image"')
	expect(html).toContain('All changes are stored.')
})

// A dynamic StyleX value with `;` inside quotes and parentheses reaches the
// server HTML whole on Switch, Popover and ScrollArea: Glaze carries StyleX's
// inline style as an object and never splits CSS text
// (src/stylex/compose.ts; the browser side is
// tests/storybook/style-merge.spec.ts).
const paint = stylex.create({
	surface: (image: string, font: string) => ({
		backgroundImage: image,
		fontFamily: font,
	}),
})
test('dynamic StyleX values reach the server HTML whole', async () => {
	const { Switch } = await import('../../src/components/switch')
	const { ScrollArea, ScrollAreaViewport } =
		await import('../../src/components/scroll-area')
	const { Popover, PopoverContent, PopoverTitle, PopoverTrigger } =
		await import('../../src/components/popover')
	const image =
		'url("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="), url(data:image/svg+xml;utf8,%3Csvg/%3E)'
	const font = '"semi;colon", serif'
	const html = renderToString(() => (
		<>
			<Switch
				aria-label="Painted"
				styles={paint.surface(image, font)}
				style={{ '--probe-user': 'switch' }}
			/>
			<ScrollArea styles={paint.surface(image, font)}>
				<ScrollAreaViewport>content</ScrollAreaViewport>
			</ScrollArea>
			<Popover defaultOpen>
				<PopoverTrigger>Open</PopoverTrigger>
				<PopoverContent
					styles={paint.surface(image, font)}
					style={{ '--probe-user': 'popover' }}
				>
					<PopoverTitle>Painted</PopoverTitle>
				</PopoverContent>
			</Popover>
		</>
	))
	const decoded = html.replaceAll('&quot;', '"').replaceAll('&#39;', "'")
	const count = (text: string) => decoded.split(text).length - 1
	expect(count('base64,PHN2Zz48L3N2Zz4=")')).toBe(3)
	expect(count('utf8,%3Csvg/%3E)')).toBe(3)
	expect(count('"semi;colon", serif')).toBe(3)
	expect(decoded).toContain('--probe-user:switch')
	expect(decoded).toContain('--probe-user:popover')
})

// workerd defines no `Element` or `Node`: a render-time `instanceof Element`
// throws there. Plain Node lacks them too; this guards the
// premise so the cases below keep exercising the path.
describe('server render without DOM classes', () => {
	test('the runtime defines no Element', () => {
		expect(typeof Element).toBe('undefined')
		expect(typeof Node).toBe('undefined')
	})

	test('ScrollReveal renders its children in the initial state', async () => {
		const { ScrollReveal } =
			await import('../../patterns/effects/scroll-effects')
		const html = renderToString(() => (
			<ScrollReveal root={() => null}>
				<div>revealed</div>
			</ScrollReveal>
		))
		expect(html).toContain('revealed')
	})

	test('ScrollReveal with an element root renders', async () => {
		const { ScrollReveal } =
			await import('../../patterns/effects/scroll-effects')
		const html = renderToString(() => (
			<ScrollReveal root={{} as never}>
				<div>revealed</div>
			</ScrollReveal>
		))
		expect(html).toContain('revealed')
	})

	test('Banner and Card resolve real children', async () => {
		const { Banner, BannerDescription } =
			await import('../../src/components/banner')
		const { Card, CardAction } = await import('../../src/components/card')
		expect(
			renderToString(() => (
				<Banner>
					<BannerDescription>described</BannerDescription>
				</Banner>
			)),
		).toContain('described')
		expect(
			renderToString(() => (
				<Card>
					<CardAction>act</CardAction>
				</Card>
			)),
		).toContain('act')
	})
})
