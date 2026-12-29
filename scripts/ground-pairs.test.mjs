// The ground pairs' contrast proof (src/palette/ground.js,
// docs/color-regions.md "Ink pairs"): every one of the 25 stock accents, light
// and dark, carries each pair at its bound, the measurements the proposal
// quotes hold, and a scale that cannot carry a ground fails generation.
import * as radix from '@radix-ui/colors'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import {
	GroundError,
	contrast,
	groundBounds,
	groundPairs,
	mix,
	over,
	parseHex,
	primaryShifts,
	solidShifts,
} from '../src/palette/ground.js'
import { accents } from './generate-scales.mjs'

const scaleOf = (name, mode) => {
	const steps = radix[mode === 'light' ? name : `${name}Dark`]
	return Object.fromEntries(
		Array.from({ length: 12 }, (_, i) => [
			`step${i + 1}`,
			steps[`${name}${i + 1}`],
		]),
	)
}

const cases = accents.flatMap(([id, name]) =>
	['light', 'dark'].map((mode) => ({
		id,
		mode,
		scale: scaleOf(name, mode),
	})),
)

test('25 accents × 2 modes, every pair at its bound', () => {
	assert.equal(cases.length, 50)
	for (const { id, mode, scale } of cases) {
		const { pairs, ratios, solidStep } = groundPairs(scale, `${id}/${mode}`)
		const label = `${id}/${mode}`
		// The choices the proof is made of.
		assert.ok([9, 10, 11].includes(solidStep), label)
		assert.equal(pairs.solid, scale[`step${solidStep}`].toLowerCase(), label)
		assert.ok(
			['#ffffff', scale.step12, scale.step1].includes(pairs.onSolid),
			`${label} onSolid is white, step 12 or step 1`,
		)
		assert.equal(pairs.tint, scale.step3, label)
		assert.equal(pairs.onTint, scale.step12, label)
		// The shade is the solid's dark side under a light ink, and back.
		assert.equal(
			pairs.solidShade,
			contrast(pairs.onSolid, '#000000') > 10 ? '#000000' : '#ffffff',
			label,
		)
		// No earlier step carries an ink: `solid` is the first that does.
		for (let n = 9; n < solidStep; n++)
			for (const ink of ['#ffffff', scale.step12, scale.step1])
				assert.ok(contrast(ink, scale[`step${n}`]) < 4.5, `${label} step${n}`)
		// The proof, re-measured independently of the generator's own check:
		// the tint inks on step 3 and step 4, the solid inks on `solid` and on
		// every surface a solid region moves toward the shade.
		const solids = [
			pairs.solid,
			...Object.values(solidShifts).map((t) =>
				mix(pairs.solid, pairs.solidShade, t),
			),
			...Object.values(solidShifts).map((t) =>
				over(pairs.solidShade, t, pairs.solid),
			),
		]
		for (const [key, bound] of Object.entries(groundBounds)) {
			if (key === 'primaryOnSolid') continue
			const grounds = key.includes('Tint') ? [pairs.tint, scale.step4] : solids
			for (const ground of grounds)
				assert.ok(
					contrast(pairs[key], ground) >= bound,
					`${label} ${key} on ${ground}`,
				)
			assert.ok(ratios[key] >= bound, `${label} ${key}`)
		}
		// A mark filled with `onTint` carrying `tint`: ≥ 3:1 against the tint.
		assert.ok(contrast(pairs.onTint, pairs.tint) >= 3, `${label} mark`)
		// A primary under the pointer. Tint: `onSolid` on the shifted fill.
		// Solid: the shifted label on the ink moved toward `solid`.
		for (const t of [primaryShifts.hover, primaryShifts.pressed]) {
			const fill = mix(pairs.solid, pairs.solidShade, t)
			assert.ok(contrast(pairs.onSolid, fill) >= 4.5, `${label} tint ${t}`)
		}
		const onInk = mix(pairs.solid, pairs.solidShade, primaryShifts.label)
		for (const t of [0, primaryShifts.hover, primaryShifts.pressed])
			assert.ok(
				contrast(onInk, mix(pairs.onSolid, pairs.solid, t)) >= 4.5,
				`${label} solid ${t}`,
			)
		assert.ok(ratios.primaryOnSolid >= 4.5, label)
	}
})

test('a primary fill moves only as far as its label allows', () => {
	// The region CSS states the proven shifts (src/styles/regions.stylex.ts).
	const css = readFileSync('src/styles/regions.stylex.ts', 'utf8')
	const stated =
		/const primaryShifts = \{ hover: '(\d+)%', pressed: '(\d+)%', label: '(\d+)%' \}/.exec(
			css,
		)
	assert.ok(stated, 'regions.stylex.ts states primaryShifts')
	assert.deepEqual(stated.slice(1).map(Number), [
		primaryShifts.hover * 100,
		primaryShifts.pressed * 100,
		primaryShifts.label * 100,
	])
	// The least label contrast of a solid region's pressed primary; with the
	// label left at `solid` the pressed ink would drop to 3.50 (orange light).
	const pressed = cases.map(({ scale }) => {
		const { pairs } = groundPairs(scale)
		const fill = mix(pairs.onSolid, pairs.solid, primaryShifts.pressed)
		return [
			contrast(mix(pairs.solid, pairs.solidShade, primaryShifts.label), fill),
			contrast(pairs.solid, fill),
		]
	})
	assert.equal(
		Math.min(...pressed.map(([shifted]) => shifted)).toFixed(2),
		'5.21',
	)
	assert.ok(Math.min(...pressed.map(([, plain]) => plain)) < 4.5)
})

test('the measurements the proposal quotes', () => {
	const at = (id, mode) => {
		const found = cases.find((c) => c.id === id && c.mode === mode)
		return groundPairs(found.scale, id)
	}
	const quoted = [
		['orange', 11, 'white', 4.51],
		['blue', 11, 'white', 4.77],
		['green', 11, 'white', 4.72],
		['yellow', 9, 'step12', 8.68],
		['amber', 9, 'step12', 7.21],
		['sky', 9, 'step12', 7.55],
	]
	for (const [id, step, ink, ratio] of quoted) {
		const { pairs, ratios, solidStep } = at(id, 'light')
		const scale = cases.find((c) => c.id === id && c.mode === 'light').scale
		assert.equal(solidStep, step, id)
		assert.equal(pairs.onSolid, ink === 'white' ? '#ffffff' : scale.step12, id)
		assert.equal(ratios.onSolid.toFixed(2), ratio.toFixed(2), id)
	}
	// Plum to indigo carry white on step 9 in both modes; the other dark
	// accents carry step 1 on step 9 (pink's step 9 needs step 10).
	for (const id of ['plum', 'purple', 'violet', 'iris', 'indigo'])
		for (const mode of ['light', 'dark']) {
			const { pairs, solidStep } = at(id, mode)
			assert.deepEqual(
				[solidStep, pairs.onSolid],
				[9, '#ffffff'],
				`${id}/${mode}`,
			)
		}
	const tints = cases.map((c) => groundPairs(c.scale))
	const onTint = tints.map(({ pairs }) => contrast(pairs.onTint, pairs.tint))
	assert.equal(Math.min(...onTint).toFixed(2), '9.82')
	// On step 4, the tint region's muted surface, onTint still reads at 9.1.
	assert.equal(Math.min(...tints.map((t) => t.ratios.onTint)).toFixed(1), '9.1')
	assert.ok(Math.min(...tints.map((t) => t.ratios.onTintMuted)) >= 4.5)
})

test('a scale that cannot carry a ground fails', () => {
	// Mid gray from step 9 to 11: neither white nor the ends reach 4.5:1.
	const flat = Object.fromEntries(
		Array.from({ length: 12 }, (_, i) => [
			`step${i + 1}`,
			i < 8 ? '#f0f0f0' : i < 11 ? '#8a8a8a' : '#6a6a6a',
		]),
	)
	assert.throws(() => groundPairs(flat, 'flat'), GroundError)
	// A step 12 too light for the tint: onTint misses 7:1.
	const pale = { ...scaleOf('blue', 'light'), step12: '#5eb1ef' }
	assert.throws(() => groundPairs(pale, 'pale'), /onTint/)
})

test('a translucent ground or ink is refused', () => {
	const blue = scaleOf('blue', 'light')
	// A ground candidate (step 9) and the ink candidates (steps 1, 12).
	for (const [key, value] of [
		['step9', '#0090ff00'],
		['step9', '#0090ff80'],
		['step12', '#113264cc'],
		['step1', '#fbfdff00'],
	])
		assert.throws(
			() => groundPairs({ ...blue, [key]: value }, 'see-through'),
			(error) =>
				error instanceof GroundError &&
				error.message.includes(`${key} is not opaque`),
			`${key} ${value}`,
		)
	// The same color, opaque, in its eight-digit spelling, is the same scale.
	assert.deepEqual(
		groundPairs({ ...blue, step9: `${blue.step9}ff` }).pairs,
		groundPairs(blue).pairs,
	)
	assert.throws(() => parseHex('#00000000'), /not an opaque hex/)
	assert.deepEqual(parseHex('#000000ff'), [0, 0, 0])
})
