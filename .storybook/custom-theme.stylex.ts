import * as stylex from '@stylexjs/stylex'

import { brandScale, font, palette } from '../src/styles/tokens.stylex'

// The "custom theme" fixture: one app-level theme that
// changes the font family, the status colors (custom-status.stylex.ts) and the brand, and (in
// `customRootThemes` in preview.tsx) pairs them with the stock pill shape and compact
// density. The Storybook `preset: custom` toolbar global applies it to the
// document root, so every component and every portal follows it from one place.
//
// A global theme replaces the mode's palette theme instead of layering on it:
// two themes of the same group on one element have no defined order. That is
// why the palette themes below restate the whole group; `pageRoles` (in the
// mode bundle) maps the roles components read onto them.

export const customLightPalette = stylex.createTheme(palette, {
	scheme: 'light',
	background: '#FAFAFA',
	foreground: '#171717',
	card: '#FFFFFF',
	cardForeground: '#171717',
	muted: '#F4F4F5',
	mutedForeground: '#737373',
	accent: '#E5E5E5',
	accentForeground: '#171717',
	selected: '#D4D4D4',
	border: 'color-mix(in oklab, #171717 12%, transparent)',
	ring: '#E5E5E5',
	input: '#E5E5E5',
	overlay: '0 0 0',
	overlayInk: '#000000',
	hover: 'rgb(0 0 0 / 0.04)',
	active: 'rgb(0 0 0 / 0.07)',
	tint: 'rgb(0 0 0 / 0.08)',
	tintHover: 'rgb(0 0 0 / 0.065)',
	checkerA: '#bbbbbb',
	checkerB: '#ffffff',
	accentTint: 'color-mix(in oklab, #E5E5E5 20%, transparent)',
	selectedFill: 'color-mix(in oklab, #D4D4D4 50%, transparent)',
})

export const customDarkPalette = stylex.createTheme(palette, {
	scheme: 'dark',
	background: '#171717',
	foreground: '#F5F5F5',
	card: '#252525',
	cardForeground: '#F5F5F5',
	muted: '#1E1E1E',
	mutedForeground: '#A3A3A3',
	accent: '#525252',
	accentForeground: '#F5F5F5',
	selected: '#525252',
	border: 'color-mix(in oklab, #F5F5F5 12%, transparent)',
	ring: '#404040',
	input: '#404040',
	overlay: '255 255 255',
	overlayInk: '#FFFFFF',
	hover: 'rgb(255 255 255 / 0.06)',
	active: 'rgb(255 255 255 / 0.1)',
	tint: 'rgb(255 255 255 / 0.25)',
	tintHover: 'rgb(255 255 255 / 0.2)',
	checkerA: '#1f1f1f',
	checkerB: '#2a2a2a',
	accentTint: 'color-mix(in oklab, #525252 12%, transparent)',
	selectedFill: 'color-mix(in oklab, #525252 40%, transparent)',
})

// The app's brand as its own 12-step scale (a fuchsia, #C026D3 at step 9),
// generated with Radix's custom color tool
// (https://www.radix-ui.com/colors/custom, background #FAFAFA / #171717, the
// pages' own). Applied with the stock `brandRoles`, so every accent-tinted part
// follows it, the primary action included.
export const customScaleLight = stylex.createTheme(brandScale, {
	step1: '#faf6fa',
	step2: '#f8f1f9',
	step3: '#f7e3fa',
	step4: '#f5d4f9',
	step5: '#f0c6f5',
	step6: '#eab4f0',
	step7: '#e09de8',
	step8: '#d47ddf',
	step9: '#c026d3',
	step10: '#af17c2',
	step11: '#9c00ae',
	step12: '#5d0068',
	alpha1: '#fb2ffb05',
	alpha2: '#c715e10a',
	alpha3: '#db06fb18',
	alpha4: '#da02f427',
	alpha5: '#cb05e336',
	alpha6: '#c203d748',
	alpha7: '#b501ca5f',
	alpha8: '#ae00c480',
	alpha9: '#b601cdd9',
	alpha10: '#a700bce8',
	alpha11: '#9c00ae',
	alpha12: '#5d0068',
	contrast: '#ffffff',
})

export const customScaleDark = stylex.createTheme(brandScale, {
	step1: '#1c131d',
	step2: '#241326',
	step3: '#39153e',
	step4: '#4b1152',
	step5: '#57185f',
	step6: '#65256d',
	step7: '#7c3485',
	step8: '#9e44aa',
	step9: '#c026d3',
	step10: '#b105c4',
	step11: '#f784ff',
	step12: '#f9d0fe',
	alpha1: '#ce00f207',
	alpha2: '#da00f811',
	alpha3: '#e10cff2b',
	alpha4: '#e300ff41',
	alpha5: '#e31bfd50',
	alpha6: '#e93dfe5f',
	alpha7: '#ec55ff79',
	alpha8: '#ec5effa2',
	alpha9: '#e82affcf',
	alpha10: '#e400febf',
	alpha11: '#f784ff',
	alpha12: '#fad1fffe',
	contrast: '#ffffff',
})

// A variable serif (New York on Apple platforms). Weight pairs carry only
// wght: the family has its own optical sizing.
export const customFont = stylex.createTheme(font, {
	sans: 'ui-serif, "New York", Georgia, serif',
	mono: 'ui-monospace, "SF Mono", Menlo, monospace',
	normal: "'wght' 400",
	medium: "'wght' 500",
	semibold: "'wght' 600",
	bold: "'wght' 700",
})
