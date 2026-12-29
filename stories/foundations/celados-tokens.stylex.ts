import * as stylex from '@stylexjs/stylex'

import { brandScale, grayScale } from '../../src/styles/tokens.stylex'

// The application token contract (README "Application tokens") exercised with
// celados.com's real palette: an app's own variables on top of Glaze's `system` themes, every
// mode-dependent value written once as light-dark(<light>, <dark>), so the
// whole page follows `color-scheme` — the OS, or next-themes' `.dark` switch.
// This file is what an app keeps in its own `src/tokens.stylex.ts`.

/**
 * Brand scale for #2B45F5 (light) / #6F83FF (dark), copied from Radix's custom
 * color tool
 * (https://www.radix-ui.com/colors/custom?accent-light=2B45F5&bg-light=FAFAFA&accent-dark=6F83FF&bg-dark=171717).
 * Applied with the stock `brandRoles`, it recolors Glaze's primary actions,
 * checked controls, focus rings and selected rows.
 */
export const celadosScale = stylex.createTheme(brandScale, {
	step1: 'light-dark(#f7f8f9, #131623)',
	step2: 'light-dark(#f0f4fb, #151929)',
	step3: 'light-dark(#e5ecfc, #1d244b)',
	step4: 'light-dark(#d6e3ff, #242b66)',
	step5: 'light-dark(#c5d8ff, #2d3678)',
	step6: 'light-dark(#b0c9ff, #374289)',
	step7: 'light-dark(#98b6ff, #434f9f)',
	step8: 'light-dark(#779bfe, #4f5ebc)',
	step9: 'light-dark(#2b45f5, #6f83ff)',
	step10: 'light-dark(#253cd4, #6476f1)',
	step11: 'light-dark(#2b47de, #9aaeff)',
	step12: 'light-dark(#182a6a, #d6e0ff)',
	alpha1: 'light-dark(#3b7bbb04, #0005f20e)',
	alpha2: 'light-dark(#c8dcff33, #0031fd14)',
	alpha3: 'light-dark(#c6d7ff66, #3251fc3a)',
	alpha4: 'light-dark(#d6e3ff, #3e52ff57)',
	alpha5: 'light-dark(#c5d8ff, #4c61ff6b)',
	alpha6: 'light-dark(#b0c9ff, #586efd7e)',
	alpha7: 'light-dark(#98b6ff, #6277ff96)',
	alpha8: 'light-dark(#5784ffcc, #657afeb6)',
	alpha9: 'light-dark(#0121f4d4, #6f83ff)',
	alpha10: 'light-dark(#011cceda, #697cfff0)',
	alpha11: 'light-dark(#0123d9d4, #9aaeff)',
	alpha12: 'light-dark(#00145be7, #d6e0ff)',
	contrast: '#ffffff',
})

/**
 * Product tokens Glaze does not own: the marketing palette, the highlight wash,
 * the marketing type ladder and the CTA geometry. Glaze's status colors
 * (`success`, `warning`, `info` and `danger` in `tokens/status.stylex`) are
 * core tokens, not redefined here.
 */
export const site = stylex.defineVars({
	page: 'light-dark(#ffffff, #08090c)',
	canvas: 'light-dark(#f5f6f8, #111319)',
	ink: 'light-dark(#0d0f14, #f3f4f7)',
	body: 'light-dark(#4a4f5c, #b2b6c2)',
	muted: 'light-dark(#7a7f8c, #7d8290)',
	line: 'light-dark(#e4e6eb, #22252e)',
	highlight: 'light-dark(#eef0ff, #171b33)',
	hero: 'clamp(44px, 7.2vw, 88px)',
	section: 'clamp(32px, 4.4vw, 52px)',
	lead: 'clamp(17px, 2vw, 20px)',
	ctaHeight: '52px',
	ctaPx: '24px',
	ctaText: '15px',
})

/**
 * Celados.com's neutrals as a `grayScale`, for `grayRoles` (README "Your own
 * neutrals"): the site's page, canvas, line, muted and ink written into the
 * steps they play (background, 2, 6 and alpha 6, 11, 12); the other steps are
 * Radix slate, the cool gray the palette sits on.
 */
export const celadosGray = stylex.createTheme(grayScale, {
	background: 'light-dark(#ffffff, #08090c)',
	panel: 'light-dark(#ffffff, #111319)',
	step1: 'light-dark(#fcfcfd, #111113)',
	step2: 'light-dark(#f5f6f8, #111319)',
	step3: 'light-dark(#f0f0f3, #212225)',
	step4: 'light-dark(#e8e8ec, #272a2d)',
	step5: 'light-dark(#e0e1e6, #2e3135)',
	step6: 'light-dark(#e4e6eb, #22252e)',
	step7: 'light-dark(#cdced6, #43484e)',
	step8: 'light-dark(#b9bbc6, #5a6169)',
	step9: 'light-dark(#8b8d98, #696e77)',
	step10: 'light-dark(#80838d, #777b84)',
	step11: 'light-dark(#7a7f8c, #7d8290)',
	step12: 'light-dark(#0d0f14, #f3f4f7)',
	alpha1: 'light-dark(#00005503, #00000000)',
	alpha2: 'light-dark(#00005506, #d8f4f609)',
	alpha3: 'light-dark(#0000330f, #ddeaf814)',
	alpha4: 'light-dark(#00002d17, #d3edf81d)',
	alpha5: 'light-dark(#0009321f, #d9edfe25)',
	alpha6: 'light-dark(#e4e6eb, #22252e)',
	alpha7: 'light-dark(#00062e32, #d9edff40)',
	alpha8: 'light-dark(#00083046, #d9edff5d)',
	alpha9: 'light-dark(#00051d74, #dfebfd6d)',
	alpha10: 'light-dark(#00071b7f, #e5edfd7b)',
	alpha11: 'light-dark(#0007149f, #f1f7feb5)',
	alpha12: 'light-dark(#000509e3, #fcfdffef)',
})
