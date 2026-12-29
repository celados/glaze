import { createElement as h, useState } from 'react'
import { Button, PopoverProvider } from 'storybook/internal/components'
import { STORY_RENDERED } from 'storybook/internal/core-events'
import { addons, types, useGlobals } from 'storybook/manager-api'
import { create } from 'storybook/theming'
import { styled } from 'storybook/theming/emotion'

import { brandSwatches, graySwatches } from './brand-swatches'
import {
	brandIds,
	grayIds,
	readGlobals,
	themeSnippet,
	type GlazeGlobals,
} from './globals'

const brand = 'Glaze'

// Review surface: the canvas gets the whole height. The addons panel (Controls) opens only on a `Playground` story,
// the ones that configure the component with args. The sidebar carries the
// Glaze name; the theme base follows the viewer's scheme, as Storybook's
// default theme does.
addons.setConfig({
	layout: { showPanel: false },
	theme: create({
		base: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
		brandTitle: brand,
		brandUrl: 'https://ui.celados.com',
	}),
})

// The panel (Controls) opens on a `Playground` story, the ones that configure
// the component with args, and closes elsewhere.
addons.register('glaze/panel', (api) => {
	let current = ''
	api.on(STORY_RENDERED, (storyId: string) => {
		if (storyId === current) return
		current = storyId
		api.togglePanel(storyId.endsWith('--playground'))
	})
})

// "Make them yours": one toolbar button whose panel sets the theme globals
// (Fluid Functionalism's docs customizer). It writes the same globals the
// stories read, so URLs follow.
type Option = readonly [value: string, title: string]
const title = (id: string) =>
	id[0]!.toUpperCase() + id.slice(1).replace('-', ' ')
// Brand and Gray are swatch rows (Radix Themes' playground): each option is
// its step 9 color.
const rows: readonly {
	key: 'theme' | 'shape' | 'size' | 'scaling' | 'brand' | 'gray' | 'preset'
	label: string
	options: readonly Option[]
	swatches?: Readonly<Record<string, string>>
}[] = [
	{
		key: 'theme',
		label: 'Theme',
		options: [
			['system', 'System'],
			['light', 'Light'],
			['dark', 'Dark'],
		],
	},
	{
		key: 'shape',
		label: 'Radius',
		options: [
			['none', 'None'],
			['small', 'Small'],
			['rounded', 'Rounded'],
			['large', 'Large'],
			['pill', 'Pill'],
			['sharp', 'Sharp'],
		],
	},
	{
		key: 'size',
		label: 'Size',
		options: [
			['default', 'Default'],
			['compact', 'Compact'],
		],
	},
	{
		key: 'scaling',
		label: 'Scaling',
		options: ['90', '95', '100', '105', '110'].map(
			(id) => [id, `${id}%`] as const,
		),
	},
	{
		key: 'brand',
		label: 'Brand',
		options: brandIds.map((id) => [id, title(id)] as const),
		swatches: brandSwatches,
	},
	{
		key: 'gray',
		label: 'Gray',
		options: grayIds.map((id) => [id, title(id)] as const),
		swatches: graySwatches,
	},
	{
		key: 'preset',
		label: 'Preset',
		options: [
			['stock', 'Stock'],
			['custom', 'Custom'],
		],
	},
]

const Panel = styled.div(({ theme }) => ({
	width: 280,
	padding: 12,
	display: 'grid',
	gap: 8,
	fontFamily: theme.typography.fonts.base,
	fontSize: theme.typography.size.s1,
	color: theme.color.defaultText,
}))
const Title = styled.div(({ theme }) => ({
	fontSize: theme.typography.size.s2,
	fontWeight: theme.typography.weight.bold,
	marginBottom: 4,
}))
const Row = styled.label({
	display: 'grid',
	gridTemplateColumns: '64px 1fr',
	alignItems: 'center',
	gap: 8,
})
const SwatchRow = styled.div({
	display: 'grid',
	gridTemplateColumns: '64px 1fr',
	alignItems: 'start',
	gap: 8,
})
const Swatches = styled.div({ display: 'flex', flexWrap: 'wrap', gap: 4 })
const Swatch = styled.button(({ theme }) => ({
	width: 20,
	height: 20,
	padding: 0,
	borderRadius: 9999,
	border: '2px solid transparent',
	backgroundClip: 'padding-box',
	cursor: 'pointer',
	outlineOffset: 1,
	'&[aria-checked="true"]': {
		boxShadow: `0 0 0 1.5px ${theme.background.content}, 0 0 0 3px ${theme.color.defaultText}`,
	},
}))
const Label = styled.span(({ theme }) => ({ color: theme.textMutedColor }))
const Select = styled.select(({ theme }) => ({
	minWidth: 0,
	height: 28,
	paddingInline: 6,
	font: 'inherit',
	color: theme.input.color,
	background: theme.input.background,
	border: `1px solid ${theme.input.border}`,
	borderRadius: theme.input.borderRadius,
	colorScheme: theme.base,
}))
const Copy = styled.button(({ theme }) => ({
	marginTop: 4,
	height: 30,
	font: 'inherit',
	fontWeight: theme.typography.weight.bold,
	color: theme.color.defaultText,
	background: 'transparent',
	border: `1px solid ${theme.appBorderColor}`,
	borderRadius: theme.input.borderRadius,
	cursor: 'pointer',
	'&:hover': { background: theme.background.hoverable },
}))

function Customizer() {
	const [raw, updateGlobals] = useGlobals()
	const globals = readGlobals(raw)
	const set = (patch: Partial<GlazeGlobals>) => updateGlobals(patch)
	const [copied, setCopied] = useState(false)
	const copy = () =>
		void navigator.clipboard.writeText(themeSnippet(globals)).then(() => {
			setCopied(true)
			setTimeout(() => setCopied(false), 1500)
		})

	const panel = h(
		Panel,
		{ 'data-glaze-customizer': '' },
		h(Title, null, 'Make them yours'),
		...rows.map((row) => {
			const swatches = row.swatches
			if (swatches)
				return h(
					SwatchRow,
					{ key: row.key },
					h(Label, null, row.label),
					h(
						Swatches,
						{ role: 'radiogroup', 'aria-label': row.label },
						row.options.map(([value, name]) =>
							h(Swatch, {
								key: value,
								type: 'button',
								role: 'radio',
								'aria-checked': globals[row.key] === value,
								'aria-label': name,
								title: name,
								style: { backgroundColor: swatches[value] },
								onClick: () => set({ [row.key]: value }),
							}),
						),
					),
				)
			return h(
				Row,
				{ key: row.key },
				h(Label, null, row.label),
				h(
					Select,
					{
						'aria-label': row.label,
						value: globals[row.key],
						onChange: (event: { target: { value: string } }) =>
							set({ [row.key]: event.target.value }),
					},
					row.options.map(([value, title]) =>
						h('option', { key: value, value }, title),
					),
				),
			)
		}),
		h(
			Copy,
			{ type: 'button', onClick: copy },
			copied ? 'Copied' : 'Copy theme',
		),
	)

	return h(PopoverProvider, {
		ariaLabel: 'Make them yours',
		placement: 'bottom-end',
		padding: 0,
		popover: panel,
		children: h(
			Button,
			{
				variant: 'ghost',
				padding: 'small',
				ariaLabel: 'Customize',
				tooltip: 'Make them yours',
			},
			h(
				'svg',
				{ width: 14, height: 14, viewBox: '0 0 14 14', 'aria-hidden': true },
				h('path', {
					fill: 'currentColor',
					fillRule: 'evenodd',
					clipRule: 'evenodd',
					d: paintBrush,
				}),
			),
		),
	})
}

// @storybook/icons' PaintBrushIcon (not a dependency of Glaze).
const paintBrush =
	'M11.854.146a.5.5 0 00-.708 0L2.983 8.31a2.24 2.24 0 00-1.074.6C.677 10.14.24 11.902.085 12.997 0 13.6 0 14 0 14s.4 0 1.002-.085c1.095-.155 2.857-.592 4.089-1.824a2.24 2.24 0 00.6-1.074l8.163-8.163a.5.5 0 000-.708l-2-2zM5.6 9.692l.942-.942L5.25 7.457l-.942.943A2.242 2.242 0 015.6 9.692zm1.649-1.65L12.793 2.5 11.5 1.207 5.957 6.75 7.25 8.043zM4.384 9.617a1.25 1.25 0 010 1.768c-.767.766-1.832 1.185-2.78 1.403-.17.04-.335.072-.49.098.027-.154.06-.318.099-.49.219-.947.637-2.012 1.403-2.779a1.25 1.25 0 011.768 0z'

addons.register('glaze/customizer', () => {
	addons.add('glaze/customizer/tool', {
		type: types.TOOL,
		title: 'Customize',
		match: ({ viewMode }) => viewMode === 'story',
		render: () => h(Customizer),
	})
})

// The page title: Storybook renders `<package> - Storybook` into the static
// page and then writes `<story> ⋅ Storybook` on every navigation, with the
// product name hard-coded. Rename it wherever it lands.
const rename = () => {
	const title = document.title
	const next = /^[^⋅]* - Storybook$|^Storybook$/.test(title)
		? brand
		: title.replace(/ ⋅ Storybook$/, ` ⋅ ${brand}`)
	if (next !== title) document.title = next
}
new MutationObserver(rename).observe(document.head, {
	subtree: true,
	childList: true,
	characterData: true,
})
rename()
