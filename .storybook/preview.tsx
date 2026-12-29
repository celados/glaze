import type { Decorator, Preview } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createEffect, createMemo, createSignal, Show } from 'solid-js'

import { brandRoles } from '../src/styles/brand-roles.stylex'
import {
	darkShadows,
	lightShadows,
	onSurface1,
} from '../src/styles/elevation.stylex'
import { pageRoles } from '../src/styles/page-roles.stylex'
import { scalings } from '../src/styles/scaling.stylex'
import { pill } from '../src/styles/shapes.stylex'
import { compact } from '../src/styles/sizes.stylex'
import {
	brands,
	grays,
	type BrandId,
	type GrayId,
} from '../src/styles/theme-catalog'
import { shapeThemes, sizeThemes } from '../src/styles/theme-names'
import { darkSurfaces, lightSurfaces } from '../src/styles/themes.stylex'
import { colors, font } from '../src/styles/tokens.stylex'
import {
	fluidRootClasses,
	type FluidCase,
} from '../stories/previews/fluid-fixture'
import { customStatusDark, customStatusLight } from './custom-status.stylex'
import {
	customDarkPalette,
	customFont,
	customLightPalette,
	customScaleDark,
	customScaleLight,
} from './custom-theme.stylex'
import {
	brandIds,
	grayIds,
	initialGlobals,
	readGlobals,
	resolveTheme,
	type FluidParameters,
} from './globals'
import { slowMotion } from './motion-tempo.stylex'

import '@celados/glaze/reset.css'
import '@celados/glaze/reveal.css'
import '@celados/glaze/chart.css'
import '@celados/glaze/markdown.css'
import '@fontsource-variable/inter/opsz.css'

/**
 * The whole root theme bundle of the custom preset: its own color theme in
 * place of the mode's (the mode's other groups stay), font, brand, pill shape
 * and compact density.
 */
function customRootThemes(mode: 'light' | 'dark') {
	const dark = mode === 'dark'
	return [
		dark ? customDarkPalette : customLightPalette,
		...pageRoles,
		dark ? darkSurfaces : lightSurfaces,
		dark ? darkShadows : lightShadows,
		onSurface1,
		...(mode === 'dark' ? customStatusDark : customStatusLight),
		mode === 'dark' ? customScaleDark : customScaleLight,
		brandRoles,
		customFont,
		pill,
		compact,
	]
}

const page = stylex.create({
	root: {
		backgroundColor: colors.background,
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
})

/**
 * Keeps text inputs native. Storybook's core loaders call testing-library's
 * `userEvent.setup()` for every story (for `play` functions), and that patches
 * each input or textarea when it first takes focus: `value`, `select()` and the
 * selection setters are wrapped to emulate a browser's UI state. Under those
 * wrappers a programmatic `select()` followed by a re-render that writes the
 * same value leaves the caret at the end instead of the selection (the color
 * picker's press-to-edit fields). Glaze stories have no `play` functions, so
 * the patch is skipped: the library marks an element as prepared with a private
 * symbol, which is read once from a probe input, and every input is marked with
 * it before the library's own focus listener sees it.
 */
let nativeInputs = false
function keepNativeInputs() {
	if (nativeInputs) return
	nativeInputs = true
	const probe = document.createElement('input')
	document.body.append(probe)
	probe.dispatchEvent(new FocusEvent('focus'))
	probe.remove()
	const prepared = Object.getOwnPropertySymbols(probe).find(
		(symbol) =>
			symbol.description === 'Node prepared with document state workarounds',
	)
	if (!prepared) return
	// A window capture listener runs before the library's document listener.
	window.addEventListener(
		'focus',
		(event) => {
			const target = event.target as Record<symbol, unknown> | null
			if (target instanceof HTMLElement) target[prepared] = prepared
		},
		{ capture: true },
	)
}

// UI SDK's test kit, loaded on demand into the story's page so the conformance
// tests run `checkPattern` against the live DOM (tests/conformance/contract.ts).
Object.assign(globalThis, {
	__uiSdkTesting: () => import('@ui-sdk/core/testing'),
})

// `theme: system` follows the viewer's scheme, live.
const darkQuery = matchMedia('(prefers-color-scheme: dark)')
const [prefersDark, setPrefersDark] = createSignal(darkQuery.matches)
darkQuery.addEventListener('change', (event) => setPrefersDark(event.matches))

const STYLEX_DEV_ID = '__stylex_virtual__'
const STYLEX_DEV_PATH = '/virtual:stylex.css'

/**
 * In Storybook dev mode, Vite transforms a story's StyleX modules lazily on
 * first import, after the iframe's initial `/virtual:stylex.css` has already
 * returned. Wait for the freshly updated dev sheet before mounting the story
 * so the first visit neither renders unstyled nor triggers initial-load CSS
 * transitions when `virtual:stylex:runtime`'s HMR fetch lands a frame later.
 */
async function syncDevStylex(): Promise<Record<string, never>> {
	try {
		const response = await fetch(`${STYLEX_DEV_PATH}?t=${Date.now()}`, {
			cache: 'no-store',
		})
		if (!response.ok) return {}
		const css = await response.text()
		let style = document.getElementById(STYLEX_DEV_ID)
		if (!style) {
			style = document.createElement('style')
			style.id = STYLEX_DEV_ID
			document.head.append(style)
		}
		if (style.textContent !== css) style.textContent = css
		for (const link of document.querySelectorAll<HTMLLinkElement>(
			'link[rel="stylesheet"]',
		))
			if (link.href.includes(STYLEX_DEV_PATH)) link.disabled = true
	} catch {}
	return {}
}

/**
 * Applies the customizer's theme, shape, size and brand the way a Glaze app
 * does: theme classes on the document root, so portaled popups inherit them. A
 * fluid story also gets the fixture's root (scrollbar gutter and page
 * background) so its stage keeps the fixture geometry.
 */
const themeRoot: Decorator = (Story, context) => {
	keepNativeInputs()
	// `system` resolved against the viewer's scheme.
	const globals = createMemo(() => {
		const raw = readGlobals(context.globals)
		return { ...raw, theme: resolveTheme(raw.theme, prefersDark()) }
	})
	const fluid = context.parameters.fluid as FluidParameters | undefined
	const classes = createMemo(() => {
		const { theme, shape, size, scaling, brand, gray, preset, tempo } =
			globals()
		const brandThemes = brands[brand as BrandId]?.[theme] ?? []
		const tempoThemes = String(tempo) === '5' ? [slowMotion] : []
		const modeBundle = (grays[gray as GrayId] ?? grays.neutral)[theme]
		if (!fluid && preset === 'custom')
			return (
				stylex.attrs(...customRootThemes(theme), ...tempoThemes, page.root)
					.class ?? ''
			)
				.split(' ')
				.filter(Boolean)
		if (fluid)
			return fluidRootClasses({
				case: fluid.case as FluidCase,
				mode: theme,
				shape,
				size,
				fixture: true,
				modeBundle,
				extra: [...brandThemes, ...scalings[`${scaling}%`], ...tempoThemes],
			})
		const attrs = stylex.attrs(
			...modeBundle,
			...brandThemes,
			shapeThemes[shape],
			sizeThemes[size],
			...scalings[`${scaling}%`],
			...tempoThemes,
			page.root,
		)
		return (attrs.class ?? '').split(' ').filter(Boolean)
	})
	createEffect(classes, (list) => {
		document.documentElement.classList.add(...list)
		return () => document.documentElement.classList.remove(...list)
	})
	// Remount on every customizer change: some components measure their themed
	// geometry once (thumbs, indicators), and a fresh mount is what a page
	// loaded with that theme shows.
	const key = createMemo(() => {
		const { theme, shape, size, scaling, brand, gray, preset, tempo } =
			globals()
		return `${theme}:${shape}:${size}:${scaling}:${brand}:${gray}:${preset}:${tempo}`
	})
	return (
		<Show when={key()} keyed>
			{() => <Story />}
		</Show>
	)
}

const preview: Preview = {
	parameters: {
		layout: 'fullscreen',
		controls: { disable: true },
		actions: { disable: true },
	},
	loaders: import.meta.env.DEV ? [syncDevStylex] : [],
	decorators: [themeRoot],
	initialGlobals,
	// Theme, shape, size, brand and preset are set from the Customize panel
	// (.storybook/manager.ts); their types stay here, without a toolbar, so
	// URL globals still parse.
	globalTypes: {
		theme: { description: 'Color mode: system, light, dark' },
		shape: { description: 'Radius: none, small, rounded, large, pill, sharp' },
		size: { description: 'Density: default, compact' },
		scaling: { description: 'Scaling: 90%, 95%, 100%, 105%, 110%' },
		brand: { description: `Brand: ${brandIds.join(', ')}` },
		gray: { description: `Gray: ${grayIds.join(', ')}` },
		preset: { description: 'Custom app theme (#29; not Fluid stories)' },
		tempo: {
			description: 'Motion tempo: every motion tier 1× or 5× slower',
			toolbar: {
				title: 'Tempo',
				icon: 'timer',
				items: [
					{ value: '1', title: '1× motion' },
					{ value: '5', title: '5× slower motion' },
				],
				dynamicTitle: true,
			},
		},
	},
}

export default preview
