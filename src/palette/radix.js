// Ported from Radix's custom palette generator: radix-ui/website
// components/generate-radix-colors.tsx at 402e749 (MIT © 2024 WorkOS,
// vendor/radix-website-LICENSE; docs/provenance.md). The algorithm is Radix's:
// the two stock scales nearest the source color are mixed by the angle they
// make with it, the mix takes the source's hue and chroma, and the lightness
// progression is moved onto the page background with Radix's Bézier easings;
// step 9 is the source color (unless it sits on the background) and step 10 its
// hover. Glaze keeps the sRGB outputs only (scales, alpha scales, step 9's
// contrast color): the display-p3 strings and the surface colors are dropped,
// as Glaze's scales are sRGB hex.
import * as RadixColors from '@radix-ui/colors'
import BezierEasing from 'bezier-easing'
import Color from 'colorjs.io'

const arrayOf12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

const grayScaleNames = ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand']

const scaleNames = [
	...grayScaleNames,
	'tomato',
	'red',
	'ruby',
	'crimson',
	'pink',
	'plum',
	'purple',
	'violet',
	'iris',
	'indigo',
	'blue',
	'cyan',
	'teal',
	'jade',
	'green',
	'grass',
	'brown',
	'orange',
	'sky',
	'mint',
	'lime',
	'yellow',
	'amber',
]

const load = (names, suffix) =>
	Object.fromEntries(
		names.map((name) => [
			name,
			Object.values(RadixColors[`${name}${suffix}`]).map((str) =>
				new Color(str).to('oklch'),
			),
		]),
	)

const lightColors = load(scaleNames, 'P3')
const darkColors = load(scaleNames, 'DarkP3')
const lightGrayColors = load(grayScaleNames, 'P3')
const darkGrayColors = load(grayScaleNames, 'DarkP3')

const hex = (color) => formatHex(color.to('srgb').toString({ format: 'hex' }))

/**
 * Radix's custom scale for one appearance: `accent` and `gray` as 12-step
 * scales with their alpha steps over `background`, and the text color on
 * accent step 9.
 */
export function generateRadixColors({ appearance, ...args }) {
	const allScales = appearance === 'light' ? lightColors : darkColors
	const grayScales = appearance === 'light' ? lightGrayColors : darkGrayColors
	const backgroundColor = new Color(args.background).to('oklch')

	const grayBaseColor = new Color(args.gray).to('oklch')
	const grayScaleColors = getScaleFromColor(
		grayBaseColor,
		grayScales,
		backgroundColor,
	)

	const accentBaseColor = new Color(args.accent).to('oklch')

	let accentScaleColors = getScaleFromColor(
		accentBaseColor,
		allScales,
		backgroundColor,
	)

	// Enforce srgb for the background color
	const backgroundHex = hex(backgroundColor)

	// Make sure we use the tint from the gray scale for when base is pure white or black
	const accentBaseHex = accentBaseColor.to('srgb').toString({ format: 'hex' })
	if (accentBaseHex === '#000' || accentBaseHex === '#fff') {
		accentScaleColors = grayScaleColors.map((color) => color.clone())
	}

	const [accent9Color, accentContrastColor] = getStep9Colors(
		accentScaleColors,
		accentBaseColor,
	)

	accentScaleColors[8] = accent9Color
	accentScaleColors[9] = getButtonHoverColor(accent9Color, [accentScaleColors])

	// Limit saturation of the text colors
	accentScaleColors[10].coords[1] = Math.min(
		Math.max(accentScaleColors[8].coords[1], accentScaleColors[7].coords[1]),
		accentScaleColors[10].coords[1],
	)
	accentScaleColors[11].coords[1] = Math.min(
		Math.max(accentScaleColors[8].coords[1], accentScaleColors[7].coords[1]),
		accentScaleColors[11].coords[1],
	)

	const accentScaleHex = accentScaleColors.map(hex)
	const grayScaleHex = grayScaleColors.map(hex)

	return {
		accentScale: accentScaleHex,
		accentScaleAlpha: accentScaleHex.map((color) =>
			getAlphaColorSrgb(color, backgroundHex),
		),
		accentContrast: hex(accentContrastColor),
		grayScale: grayScaleHex,
		grayScaleAlpha: grayScaleHex.map((color) =>
			getAlphaColorSrgb(color, backgroundHex),
		),
		background: backgroundHex,
	}
}

function getStep9Colors(scale, accentBaseColor) {
	const referenceBackgroundColor = scale[0]
	const distance = accentBaseColor.deltaEOK(referenceBackgroundColor) * 100

	// If the accent base color is close to the page background color, it's likely
	// white on white or black on black, so we want to return something that makes sense instead
	if (distance < 25) {
		return [scale[8], getTextColor(scale[8])]
	}

	return [accentBaseColor, getTextColor(accentBaseColor)]
}

function getButtonHoverColor(source, scales) {
	const [L, C, H] = source.coords
	const newL = L > 0.4 ? L - 0.03 / (L + 0.1) : L + 0.03 / (L + 0.1)
	const newC = L > 0.4 && !isNaN(H) ? C * 0.93 + 0 : C
	const buttonHoverColor = new Color('oklch', [newL, newC, H])

	// Find closest in-scale color to donate the chroma and hue.
	// Especially useful when the source color is pure white or black,
	// but the gray scale is tinted.
	let closestColor = buttonHoverColor
	let minDistance = Infinity

	scales.forEach((scale) => {
		for (const color of scale) {
			const distance = buttonHoverColor.deltaEOK(color)
			if (distance < minDistance) {
				minDistance = distance
				closestColor = color
			}
		}
	})

	buttonHoverColor.coords[1] = closestColor.coords[1]
	buttonHoverColor.coords[2] = closestColor.coords[2]
	return buttonHoverColor
}

function getScaleFromColor(source, scales, backgroundColor) {
	const allColors = []

	Object.entries(scales).forEach(([name, scale]) => {
		for (const color of scale) {
			const distance = source.deltaEOK(color)
			allColors.push({ scale: name, distance, color })
		}
	})

	allColors.sort((a, b) => a.distance - b.distance)

	// Remove non-unique scales
	const closestColors = allColors.filter(
		(color, i, arr) =>
			i === arr.findIndex((value) => value.scale === color.scale),
	)

	// If the next two closest colors are both grays, remove the second one until
	// it's not a gray anymore: the grays are all extremely close to each other,
	// so a second gray gives no useful data for the comparison below.
	const allAreGrays = closestColors.every((color) =>
		grayScaleNames.includes(color.scale),
	)
	if (!allAreGrays && grayScaleNames.includes(closestColors[0].scale)) {
		while (grayScaleNames.includes(closestColors[1].scale)) {
			closestColors.splice(1, 1)
		}
	}

	const colorA = closestColors[0]
	const colorB = closestColors[1]

	// The source color C and its two closest scale colors A and B form a
	// triangle. When neither angle A nor B is obtuse, mixing A and B in the
	// proportion of AD to BD (D the foot of C on AB) gives a base closer to the
	// source than either; when one is obtuse, B adds nothing and A is used
	// alone. The sides are named after the angles they face.
	const a = colorB.distance
	const b = colorA.distance
	const c = colorA.color.deltaEOK(colorB.color)

	// The ratio of AD to BD is the ratio of the tangents of the opposite angles.
	const cosA = (b ** 2 + c ** 2 - a ** 2) / (2 * b * c)
	const radA = Math.acos(cosA)
	const sinA = Math.sin(radA)

	const cosB = (a ** 2 + c ** 2 - b ** 2) / (2 * a * c)
	const radB = Math.acos(cosB)
	const sinB = Math.sin(radB)

	// Tangent of angle C in the ACD triangle
	const tanC1 = cosA / sinA

	// Tangent of angle C in the BCD triangle
	const tanC2 = cosB / sinB

	// How much of scale B to mix into scale A; "0" or less is the obtuse case,
	// which uses scale A alone.
	const ratio = Math.max(0, tanC1 / tanC2) * 0.5

	// The base scale is a mix of the two closest scales in that ratio
	const scaleA = scales[colorA.scale]
	const scaleB = scales[colorB.scale]
	const scale = arrayOf12.map((i) =>
		new Color(Color.mix(scaleA[i], scaleB[i], ratio)).to('oklch'),
	)

	// Get the closest color from the pre-mixed scale we created
	const baseColor = scale
		.slice()
		.sort((x, y) => source.deltaEOK(x) - source.deltaEOK(y))[0]

	// Note the chroma difference between the source color and the base color
	const ratioC = source.coords[1] / baseColor.coords[1]

	// Modify hue and chroma of the scale to match the source color
	scale.forEach((color) => {
		color.coords[1] = Math.min(source.coords[1] * 1.5, color.coords[1] * ratioC)
		color.coords[2] = source.coords[2]
	})

	// Light mode
	if (scale[0].coords[0] > 0.5) {
		const lightnessScale = scale.map(({ coords }) => coords[0])
		const backgroundL = Math.max(0, Math.min(1, backgroundColor.coords[0]))
		const newLightnessScale = transposeProgressionStart(
			backgroundL,
			// Add white as the first "step" of the light scale
			[1, ...lightnessScale],
			lightModeEasing,
		)

		// Remove the step we added
		newLightnessScale.shift()

		newLightnessScale.forEach((lightness, i) => {
			scale[i].coords[0] = lightness
		})

		return scale
	}

	// Dark mode
	const ease = [...darkModeEasing]
	const referenceBackgroundColorL = scale[0].coords[0]
	const backgroundColorL = Math.max(0, Math.min(1, backgroundColor.coords[0]))

	// If background is lighter than step 0, we want to gradually change the easing to linear
	const ratioL = backgroundColorL / referenceBackgroundColorL

	if (ratioL > 1) {
		const maxRatio = 1.5

		for (let i = 0; i < ease.length; i++) {
			const metaRatio = (ratioL - 1) * (maxRatio / (maxRatio - 1))
			ease[i] = ratioL > maxRatio ? 0 : Math.max(0, ease[i] * (1 - metaRatio))
		}
	}

	const lightnessScale = scale.map(({ coords }) => coords[0])
	const backgroundL = backgroundColor.coords[0]
	const newLightnessScale = transposeProgressionStart(
		backgroundL,
		lightnessScale,
		ease,
	)

	newLightnessScale.forEach((lightness, i) => {
		scale[i].coords[0] = lightness
	})

	return scale
}

function getTextColor(background) {
	const white = new Color('oklch', [1, 0, 0])

	if (Math.abs(white.contrastAPCA(background)) < 40) {
		const [, C, H] = background.coords
		return new Color('oklch', [0.25, Math.max(0.08 * C, 0.04), H])
	}

	return white
}

// target = background * (1 - alpha) + foreground * alpha
// alpha = (target - background) / (foreground - background)
// Expects 0-1 numbers for the RGB channels
function getAlphaColor(
	targetRgb,
	backgroundRgb,
	rgbPrecision,
	alphaPrecision,
	targetAlpha,
) {
	const [tr, tg, tb] = targetRgb.map((c) => Math.round(c * rgbPrecision))
	const [br, bg, bb] = backgroundRgb.map((c) => Math.round(c * rgbPrecision))

	// Is the background color lighter, RGB-wise, than target color?
	// Decide whether we want to add as little color or as much color as possible,
	// darkening or lightening the background respectively.
	// If at least one of the bits of the target RGB value
	// is lighter than the background, we want to lighten it.
	let desiredRgb = 0
	if (tr > br) {
		desiredRgb = rgbPrecision
	} else if (tg > bg) {
		desiredRgb = rgbPrecision
	} else if (tb > bb) {
		desiredRgb = rgbPrecision
	}

	const alphaR = (tr - br) / (desiredRgb - br)
	const alphaG = (tg - bg) / (desiredRgb - bg)
	const alphaB = (tb - bb) / (desiredRgb - bb)

	const isPureGray = [alphaR, alphaG, alphaB].every((alpha) => alpha === alphaR)

	// No need for precision gymnastics with pure grays, and we can get cleaner output
	if (!targetAlpha && isPureGray) {
		// Convert back to 0-1 values
		const V = desiredRgb / rgbPrecision
		return [V, V, V, alphaR]
	}

	const clampRgb = (n) =>
		isNaN(n) ? 0 : Math.min(rgbPrecision, Math.max(0, n))
	const clampA = (n) =>
		isNaN(n) ? 0 : Math.min(alphaPrecision, Math.max(0, n))
	const maxAlpha = targetAlpha ?? Math.max(alphaR, alphaG, alphaB)

	const A = clampA(Math.ceil(maxAlpha * alphaPrecision)) / alphaPrecision
	let R = clampRgb(((br * (1 - A) - tr) / A) * -1)
	let G = clampRgb(((bg * (1 - A) - tg) / A) * -1)
	let B = clampRgb(((bb * (1 - A) - tb) / A) * -1)

	R = Math.ceil(R)
	G = Math.ceil(G)
	B = Math.ceil(B)

	const blendedR = blendAlpha(R, A, br)
	const blendedG = blendAlpha(G, A, bg)
	const blendedB = blendAlpha(B, A, bb)

	// Correct for rounding errors in light mode
	if (desiredRgb === 0) {
		if (tr <= br && tr !== blendedR) {
			R = tr > blendedR ? R + 1 : R - 1
		}

		if (tg <= bg && tg !== blendedG) {
			G = tg > blendedG ? G + 1 : G - 1
		}

		if (tb <= bb && tb !== blendedB) {
			B = tb > blendedB ? B + 1 : B - 1
		}
	}

	// Correct for rounding errors in dark mode
	if (desiredRgb === rgbPrecision) {
		if (tr >= br && tr !== blendedR) {
			R = tr > blendedR ? R + 1 : R - 1
		}

		if (tg >= bg && tg !== blendedG) {
			G = tg > blendedG ? G + 1 : G - 1
		}

		if (tb >= bb && tb !== blendedB) {
			B = tb > blendedB ? B + 1 : B - 1
		}
	}

	// Convert back to 0-1 values
	R = R / rgbPrecision
	G = G / rgbPrecision
	B = B / rgbPrecision

	return [R, G, B, A]
}

// Important – I empirically discovered that this rounding is how the browser actually overlays
// transparent RGB bits over each other. It does NOT round the whole result altogether.
function blendAlpha(foreground, alpha, background, round = true) {
	if (round) {
		return Math.round(background * (1 - alpha)) + Math.round(foreground * alpha)
	}

	return background * (1 - alpha) + foreground * alpha
}

function getAlphaColorSrgb(targetColor, backgroundColor, targetAlpha) {
	const [r, g, b, a] = getAlphaColor(
		new Color(targetColor).to('srgb').coords,
		new Color(backgroundColor).to('srgb').coords,
		255,
		255,
		targetAlpha,
	)

	return formatHex(new Color('srgb', [r, g, b], a).toString({ format: 'hex' }))
}

// Format shortform hex to longform
function formatHex(str) {
	if (!str.startsWith('#')) {
		return str
	}

	if (str.length === 4) {
		const [hash, r, g, b] = str
		return hash + r + r + g + g + b + b
	}

	if (str.length === 5) {
		const [hash, r, g, b, a] = str
		return hash + r + r + g + g + b + b + a + a
	}

	return str
}

const darkModeEasing = [1, 0, 1, 0]
const lightModeEasing = [0, 2, 0, 2]

function transposeProgressionStart(to, arr, curve) {
	return arr.map((n, i, all) => {
		const lastIndex = all.length - 1
		const diff = all[0] - to
		const fn = BezierEasing(...curve)
		return n - diff * fn(1 - i / lastIndex)
	})
}
