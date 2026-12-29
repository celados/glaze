import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Card,
	CardButton,
	CardDescription,
	CardFooter,
	CardGroup,
	CardHeader,
	CardImage,
	CardMedia,
	CardTitle,
} from '@celados/glaze/card'
import {
	IconCircle,
	IconLightbulb,
	IconMoon,
	IconPalette,
	IconSearch,
	IconShield,
} from '@celados/glaze/icons'
import { brand } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's card playground (lib/docs/playgrounds/card.tsx): a real CardGroup
// driven by the card's parts and the group's layout. Two constraints apply on
// top of the controls, as in FF: an image needs separated tiles (each card
// clips it to its own corners), and inline cards take one column.

const s = stylex.create({
	frame: { width: '100%', maxWidth: 560 },
	// FF's `accent` media: the glyph in the accent on an accent-tinted tile.
	tile: {
		backgroundColor: `color-mix(in oklab, ${brand.accent} 16%, transparent)`,
	},
	glyph: { color: brand.accent },
})

const banner =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23c7d2fe'/%3E%3Cstop offset='1' stop-color='%23fbcfe8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='640' height='360' fill='url(%23a)'/%3E%3Ccircle cx='320' cy='180' r='72' fill='%23ffffff' fill-opacity='.6'/%3E%3C/svg%3E"
const logo =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' rx='14' fill='%23111827'/%3E%3Cpath d='M20 44 32 18l12 26z' fill='%23fbbf24'/%3E%3C/svg%3E"

const ITEMS: { icon: IconComponent; title: string; description: string }[] = [
	{
		icon: IconCircle,
		title: 'Fluid motion',
		description: 'Spring-tuned transitions calibrated across three tiers',
	},
	{
		icon: IconShield,
		title: 'Accessible by default',
		description: 'Focus-visible rings and ARIA roles in every part',
	},
	{
		icon: IconPalette,
		title: 'Yours to theme',
		description: 'Swap radius, icons and density at runtime',
	},
	{
		icon: IconMoon,
		title: 'Dark mode ready',
		description: 'Tokens adapt to light and dark automatically',
	},
	{
		icon: IconSearch,
		title: 'Fluid hover',
		description: 'A magnetic highlight previews where a click lands',
	},
	{
		icon: IconLightbulb,
		title: 'Copy-in patterns',
		description: 'Compositions you copy into your app and own',
	},
]

/** The controls with FF's constraints applied. */
function read(values: PlaygroundValues) {
	const inline = values.orientation === 'inline'
	const media = String(values.media)
	const fluidHover = values.fluidHover === true
	const columns = inline ? 1 : Number(values.columns)
	return {
		inline,
		media,
		columns,
		border: values.border === true,
		separated: media === 'image' || values.separated === true,
		fluidHover,
		colored: values.colored === true && !fluidHover && media === 'icon',
		description: values.description === true,
		primary: values.primary === true,
		secondary: values.secondary === true,
		ghost: values.ghost === true,
		selected: values.selected === true,
		// 3 columns fill two even rows; every other layout shows 4.
		count: columns === 3 ? 6 : 4,
	}
}

function CardPlayground(props: { values: PlaygroundValues }) {
	const o = () => read(props.values)
	const [chosen, setChosen] = createSignal(0)
	const items = () => ITEMS.slice(0, o().count)
	const small = () => o().media === 'icon' || o().media === 'logo'
	// Stacked: primary, secondary, ghost. A plain inline row ends on the
	// primary; an inline image card keeps them under its text, in order.
	const buttons = () => {
		const list = [
			...(o().primary ? (['primary'] as const) : []),
			...(o().secondary ? (['secondary'] as const) : []),
			...(o().ghost ? (['ghost'] as const) : []),
		]
		return o().inline && o().media !== 'image' ? list.reverse() : list
	}
	const media = (icon: IconComponent) => (
		<Show
			when={o().media === 'icon'}
			fallback={<CardMedia logo={logo} logoAlt="" size={32} />}
		>
			<CardMedia
				icon={icon}
				styles={o().colored ? s.tile : undefined}
				iconStyles={o().colored ? s.glyph : undefined}
			/>
		</Show>
	)
	return (
		<div {...stylex.attrs(s.frame)}>
			<CardGroup
				orientation={o().inline ? 'inline' : 'card'}
				columns={o().columns}
				border={o().border ? 'outlined' : 'none'}
				separated={o().separated}
				fluidHover={o().fluidHover}
			>
				<For each={items()}>
					{(item, index) => (
						<Card
							label={item.title}
							// Always a click target, so the fluid hover has something to
							// light; the selection listens only when it is on.
							selected={
								o().selected && index() === Math.min(chosen(), o().count - 1)
							}
							onClick={() => o().selected && setChosen(index())}
						>
							<Show when={o().media === 'image'}>
								<CardImage src={banner} />
							</Show>
							<Show when={small() && o().inline}>{media(item.icon)}</Show>
							<CardHeader>
								<Show when={small() && !o().inline}>{media(item.icon)}</Show>
								<CardTitle>{item.title}</CardTitle>
								<Show when={o().description}>
									<CardDescription>{item.description}</CardDescription>
								</Show>
							</CardHeader>
							<Show when={buttons().length}>
								<CardFooter>
									<For each={buttons()}>
										{(variant) => (
											<Show
												when={variant === 'primary'}
												fallback={
													<Show
														when={variant === 'secondary'}
														fallback={<CardButton>Connect</CardButton>}
													>
														<CardButton variant="secondary">
															Learn more
														</CardButton>
													</Show>
												}
											>
												<CardButton variant="primary">Get started</CardButton>
											</Show>
										)}
									</For>
								</CardFooter>
							</Show>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const o = read(values)
	const group = [
		...(o.inline ? ['orientation="inline"'] : []),
		...(o.columns !== 1 ? [`columns={${o.columns}}`] : []),
		...(o.border ? ['border="outlined"'] : []),
		...(o.separated ? ['separated'] : []),
		...(o.fluidHover ? [] : ['fluidHover={false}']),
	]
	const small =
		o.media === 'icon'
			? o.colored
				? '<CardMedia icon={IconSearch} styles={accent.tile} iconStyles={accent.glyph} />'
				: '<CardMedia icon={IconSearch} />'
			: o.media === 'logo'
				? '<CardMedia logo={logo} logoAlt="" size={32} />'
				: null
	const image = o.media === 'image' ? '<CardImage src={image} />' : null
	const buttons = [
		...(o.primary
			? ['<CardButton variant="primary">Get started</CardButton>']
			: []),
		...(o.secondary
			? ['<CardButton variant="secondary">Learn more</CardButton>']
			: []),
		...(o.ghost ? ['<CardButton>Connect</CardButton>'] : []),
	]
	const ordered =
		o.inline && o.media !== 'image' ? [...buttons].reverse() : buttons
	const footer = ordered.length
		? ['<CardFooter>', ...ordered.map((b) => `\t${b}`), '</CardFooter>']
		: []
	const header = [
		'<CardHeader>',
		...(small && !o.inline ? [`\t${small}`] : []),
		'\t<CardTitle>Find critical bugs</CardTitle>',
		...(o.description
			? ['\t<CardDescription>Analyze recent commits…</CardDescription>']
			: []),
		'</CardHeader>',
	]
	const inner = [
		...(image ? [image] : []),
		...(small && o.inline ? [small] : []),
		...header,
		...footer,
	]
	const parts = [
		'Card',
		...(ordered.length ? ['CardButton'] : []),
		...(o.description ? ['CardDescription'] : []),
		...(ordered.length ? ['CardFooter'] : []),
		'CardGroup',
		'CardHeader',
		...(image ? ['CardImage'] : []),
		...(small ? ['CardMedia'] : []),
		'CardTitle',
	]
	const card = o.selected
		? '<Card label="Find critical bugs" selected={selected() === 0} onClick={() => setSelected(0)}>'
		: '<Card label="Find critical bugs" onClick={open}>'
	return [
		`import { ${parts.join(', ')} } from '@celados/glaze/card'`,
		...(o.media === 'icon'
			? ["import { IconSearch } from '@celados/glaze/icons'"]
			: []),
		...(o.colored
			? [
					"import { brand } from '@celados/glaze/tokens.stylex'",
					"import * as stylex from '@stylexjs/stylex'",
					'',
					'const accent = stylex.create({',
					'\ttile: {',
					'\t\tbackgroundColor: `color-mix(in oklab, ${brand.accent} 16%, transparent)`,',
					'\t},',
					'\tglyph: { color: brand.accent },',
					'})',
				]
			: []),
		'',
		`<CardGroup${group.length ? ` ${group.join(' ')}` : ''}>`,
		`\t${card}`,
		...inner.map((line) => `\t\t${line}`),
		'\t</Card>',
		'\t{/* …three more */}',
		'</CardGroup>',
	].join('\n')
}

const pick = <T,>(list: readonly T[]): T =>
	list[Math.floor(Math.random() * list.length)]!

export default {
	Component: CardPlayground,
	controls: [
		{
			key: 'media',
			label: 'Media',
			section: 'Card',
			options: [
				{ value: 'icon', label: 'Icon' },
				{ value: 'logo', label: 'Logo' },
				{ value: 'image', label: 'Image' },
				{ value: 'none', label: 'None' },
			],
		},
		{ key: 'description', label: 'Description', toggle: true },
		{ key: 'primary', label: 'Primary button', toggle: true },
		{ key: 'secondary', label: 'Secondary button', toggle: true },
		{ key: 'ghost', label: 'Ghost button', toggle: true },
		{
			key: 'orientation',
			label: 'Orientation',
			section: 'Card group',
			options: [
				{ value: 'card', label: 'Card' },
				{ value: 'inline', label: 'Inline' },
			],
		},
		{
			key: 'columns',
			label: 'Columns',
			disabled: (values) => values.orientation === 'inline',
			shows: (values) =>
				values.orientation === 'inline' ? '1' : String(values.columns),
			options: [
				{ value: '1', label: '1' },
				{ value: '2', label: '2' },
				{ value: '3', label: '3' },
			],
		},
		{ key: 'border', label: 'Border', toggle: true },
		{
			key: 'separated',
			label: 'Separated',
			toggle: true,
			disabled: (values) => values.media === 'image',
			shows: (values) => read(values).separated,
		},
		{ key: 'fluidHover', label: 'Fluid hover', toggle: true },
		{
			// The accent tile is for cards with no hover fill.
			key: 'colored',
			label: 'Colored icon',
			toggle: true,
			disabled: (values) =>
				values.fluidHover === true || values.media !== 'icon',
			shows: (values) => read(values).colored,
		},
		{ key: 'selected', label: 'Selected', toggle: true },
	],
	initial: {
		media: 'icon',
		description: true,
		primary: false,
		secondary: false,
		ghost: false,
		orientation: 'card',
		columns: '2',
		border: false,
		separated: false,
		fluidHover: true,
		colored: false,
		selected: false,
	},
	// FF's randomize: a description and the hover fill most of the time.
	shuffle: () => ({
		media: pick(['icon', 'logo', 'image', 'none']),
		description: Math.random() > 0.25,
		primary: Math.random() > 0.4,
		secondary: Math.random() > 0.6,
		ghost: Math.random() > 0.6,
		selected: Math.random() > 0.6,
		orientation: pick(['card', 'inline']),
		columns: pick(['1', '2', '3']),
		border: Math.random() > 0.5,
		separated: Math.random() > 0.5,
		fluidHover: Math.random() > 0.2,
	}),
	code,
	stage: { padding: 'compact', minHeight: 600 },
} satisfies Playground
