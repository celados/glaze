import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { Slider } from '../../../src/components/slider'

// Slider's own server-render cases (bun run test:ssr). Every module's plain
// server render is tests/ssr/solid.test.tsx; the hydration pair
// (tests/ssr/hydration/components/slider.*) asserts the page's server HTML.

const render = (props: object) =>
	renderToString(() => createComponent(Slider as never, props as never))

test('the server renders one thumb per value, each named and in its format', () => {
	const html = render({
		label: 'Price',
		defaultValue: [0.25, 0.75],
		max: 1,
		step: 0.05,
		format: { style: 'percent' },
	})
	expect(html.match(/role="slider"/g)).toHaveLength(2)
	expect(html).toContain('aria-label="Price minimum"')
	expect(html).toContain('aria-label="Price maximum"')
	expect(html).toMatch(/aria-valuetext="25%"/)
	expect(html).toMatch(/aria-valuetext="75%"/)
	// The `track` look's value: "<label>: " and each end, editable on a click.
	expect(html).toContain('<span data-slot="slider-label"')
	expect(html.match(/data-slot="slider-value-text"[^>]*>(\d+%)</g)).toEqual([
		expect.stringContaining('>25%<'),
		expect.stringContaining('>75%<'),
	])
	// A range's group is named by the label.
	expect(html).toMatch(/data-slot="slider" role="group"[^>]*aria-label="Price"/)
	// The form value is the range.
	expect(html).toMatch(
		/data-slot="slider-input" type="hidden" value="0.25\/0.75"/,
	)
})

test('the pips, the occluders and a value list are server HTML too', () => {
	const pips = render({
		label: 'Level',
		variant: 'pips',
		defaultValue: 2,
		max: 4,
	})
	// Five pips (0 to 4), one row value, its occluder copy without a role.
	expect(pips.match(/data-slot="slider-step"/g)).toHaveLength(5)
	expect(pips.match(/data-slot="slider-value"/g)).toHaveLength(1)
	expect(pips.match(/role="status"/g)).toHaveLength(1)
	expect(pips).toContain('--x---glaze-slider-p0:0.5')
	// A value list: the entries are the value, the form value and the bounds;
	// the step is the decimal grid the entries are written on (0.1).
	const list = render({
		label: 'Rating',
		steps: [0.1, 0.5, 0.7, 1.1, 1.3],
		showSteps: true,
		defaultValue: 0.5,
	})
	expect(list).toMatch(
		/role="slider" type="range"[^>]*min="0.1" max="1.3" step="0.1" value="0.5"/,
	)
	expect(list.match(/data-slot="slider-step"/g)).toHaveLength(5)
	const bare = render({
		'aria-label': 'Hue',
		defaultValue: 10,
		showValue: false,
	})
	expect(bare).not.toMatch(/data-slot="slider-value"/)
	expect(bare.match(/aria-label="Hue"/g)).toHaveLength(2)
})
