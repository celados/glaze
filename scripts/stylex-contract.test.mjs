import { transform } from 'lightningcss'
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { viteOptions } from '../src/vite.js'

test('consumer options preserve token-driven light-dark even for older targets', () => {
	const css = transform({
		filename: 'consumer.css',
		code: Buffer.from(
			'.card{color-scheme:var(--scheme);color:light-dark(red,yellow)}',
		),
		targets: { chrome: 100 << 16 },
		...viteOptions(import.meta.dirname).lightningcssOptions,
	}).code.toString()
	assert.match(css, /light-dark\(/)
	assert.doesNotMatch(css, /--lightningcss-(light|dark)/)
})

const tokenDefaults =
	'@layer priority1{:root{--a:var(--b, 1)}@media (prefers-color-scheme:dark){:root{--a:2}}}.x:root,.x{--a:3}'

test('token defaults stay on :root unless the build targets shadow roots', () => {
	const css = transform({
		filename: 'consumer.css',
		code: Buffer.from(tokenDefaults),
		...viteOptions(import.meta.dirname).lightningcssOptions,
	}).code.toString()
	assert.doesNotMatch(css, /:host/)
})

test('shadowRoot also sets token defaults on :host, leaving themes alone', () => {
	const css = transform({
		filename: 'consumer.css',
		code: Buffer.from(tokenDefaults),
		minify: true,
		...viteOptions(import.meta.dirname, { shadowRoot: true })
			.lightningcssOptions,
	}).code.toString()
	assert.equal(css.match(/:root,:host\{/g)?.length, 2)
	assert.match(css, /\.x:root,\.x\{--a:3\}/)
})
