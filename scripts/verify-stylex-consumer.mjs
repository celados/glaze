import { chromium, expect } from '@playwright/test'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { consumerBin } from './consumer-install.mjs'

// Reuse the isolated consumer's installed artifact, never the workspace source.
export async function verifyStylexConsumer(parent, freePort) {
	const cwd = path.join(parent, 'stylex-ssr')
	mkdirSync(path.join(cwd, 'src'), { recursive: true })
	writeFileSync(
		path.join(cwd, 'vite.config.ts'),
		`
import {defineConfig} from 'vite-plus';
import solid from '@solidjs/vite-plugin';
import stylex from '@stylexjs/unplugin';
import {viteOptions} from '@celados/glaze/vite';
export default defineConfig({
 root:import.meta.dirname,
 plugins:[stylex.vite(viteOptions(import.meta.dirname)),solid({start:true,ssr:true})],
 resolve:{dedupe:['solid-js','@solidjs/web']},
 optimizeDeps:{exclude:['solid-js','@solidjs/web']},
 ssr:{noExternal:[/@celados\\//],optimizeDeps:{exclude:['solid-js','@solidjs/web']}},
 // Written once, before the server starts. macOS FSEvents replays those writes as changes after
 // startup (later the busier fseventsd is), and a reload mid-request breaks Solid's SSR owner ids.
 // Polling baselines mtimes at startup, so only the HMR edit below is a change.
 server:{watch:{usePolling:true,interval:100,ignored:['**/tsconfig.json','**/vite.config.ts']}}
});`,
	)
	writeFileSync(
		path.join(cwd, 'src/Document.tsx'),
		`
import {HydrationScript} from '@solidjs/web';
import type {ParentProps} from 'solid-js';
import '@celados/glaze/reset.css';
export default function Document(props: ParentProps){return <html><head><HydrationScript/>
{import.meta.env.DEV && <><link rel="stylesheet" href="/virtual:stylex.css"/><script type="module" src="/@id/virtual:stylex:runtime"/></>}
</head><body>{props.children}</body></html>}`,
	)
	const app = `
import * as stylex from '@stylexjs/stylex';
import {createSignal} from 'solid-js';
import {button} from '@celados/glaze/stylex/button';
import {Tabs,TabsList,TabsTab} from '@celados/glaze/tabs';
import {colors} from '@celados/glaze/tokens.stylex';
const theme=stylex.createTheme(colors,{foreground:'#123456',background:'#ffffff'});
// button() spreads class/style onto a native element. The tabs: the server and client must allocate the same
// hydration ids for each item (Ark's machine ids and the indicator).
export default function App(){const [count,setCount]=createSignal(0);return <main {...stylex.attrs(theme)}><button type="button" onClick={()=>setCount(count()+1)} {...button()}>Count {count()}</button><Tabs defaultValue="one"><TabsList aria-label="Scenes">{['One','Two','Three'].map(label=><TabsTab value={label.toLowerCase()} label={label}/>)}</TabsList></Tabs></main>}`
	writeFileSync(path.join(cwd, 'src/App.tsx'), app)
	writeFileSync(
		path.join(cwd, 'tsconfig.json'),
		JSON.stringify({
			extends: '../tsconfig.json',
			compilerOptions: { types: ['node', 'vite/client'] },
			files: ['src/App.tsx', 'src/Document.tsx', 'vite.config.ts'],
		}),
	)
	execFileSync(
		consumerBin(parent, 'tsrs'),
		['--noEmit', '--project', path.join(cwd, 'tsconfig.json')],
		{ cwd: parent, stdio: 'pipe' },
	)
	// Keep the package cwd: unplugin discovers dependencies from that manifest,
	// while Vite's root selects the nested application (as in a web/ project).
	const results = {}

	for (const mode of ['dev', 'preview']) {
		console.log(`Solid StyleX SSR: ${mode}`)
		if (mode === 'preview')
			execFileSync(
				consumerBin(parent, 'vp'),
				['build', '--config', path.join(cwd, 'vite.config.ts')],
				{ cwd: parent, stdio: 'pipe' },
			)
		const port = await freePort()
		const origin = `http://127.0.0.1:${port}`
		const server = spawn(
			consumerBin(parent, 'vp'),
			[
				mode,
				'--config',
				path.join(cwd, 'vite.config.ts'),
				'--host',
				'127.0.0.1',
				'--port',
				String(port),
				'--strictPort',
			],
			{ cwd: parent, stdio: ['ignore', 'pipe', 'pipe'], detached: true },
		)
		let log = ''
		server.stdout.on('data', (data) => {
			log += data
		})
		server.stderr.on('data', (data) => {
			log += data
		})
		let browser
		let page
		try {
			let html
			let lastResponse = ''
			for (let i = 0; i < 200; i++) {
				try {
					const response = await fetch(origin, {
						headers: { accept: 'text/html' },
						signal: AbortSignal.timeout(5000),
					})
					lastResponse = `${response.status}: ${await response.text()}`
					if (response.ok) {
						html = lastResponse
						break
					}
				} catch {}
				await new Promise((resolve) => setTimeout(resolve, 100))
			}
			if (!html)
				throw new Error(`SSR ${mode} did not start: ${lastResponse} ${log}`)
			expect(html).toContain('Count ')
			expect(html).toContain('<button')
			// macOS fs.watch replays the source writes above as changes after startup, and a
			// program reload during the page's SSR request breaks Solid's owner ids. Open the
			// page once the server has been quiet for a second.
			for (let seen = -1; seen !== log.length;) {
				seen = log.length
				await new Promise((resolve) => setTimeout(resolve, 1000))
			}
			browser = await chromium.launch({ channel: 'chromium' })
			page = await browser.newPage()
			const errors = []
			page.on('pageerror', (error) => errors.push(error.message))
			// Dev builds report hydration mismatches on the console only.
			page.on('console', (message) => {
				if (/Hydration key miss|unclaimed server-rendered/.test(message.text()))
					errors.push(message.text())
			})
			await page.goto(origin)
			const button = page.getByRole('button', { name: /^Count/ })
			// button() paints its fill on the ::before surface layer.
			const surfaceFill = () =>
				button.evaluate(
					(el) => getComputedStyle(el, '::before').backgroundColor,
				)
			await expect.poll(surfaceFill).toBe('rgb(18, 52, 86)')
			await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')
			await expect(button).toHaveCSS('padding-left', '16px')
			results[mode] = await button.evaluate((el) => {
				const s = getComputedStyle(el)
				const fill = getComputedStyle(el, '::before')
				return {
					color: s.color,
					background: fill.backgroundColor,
					padding: s.padding,
				}
			})
			expect(errors).toEqual([])
			await button.click()
			await expect(button).toHaveText('Count 1')
			const rail = page.getByRole('tablist', { name: 'Scenes' })
			await expect(rail.getByRole('tab')).toHaveCount(3)
			await rail.getByRole('tab', { name: 'Three' }).click()
			await expect(rail.getByRole('tab', { name: 'Three' })).toHaveAttribute(
				'aria-selected',
				'true',
			)
			await page.mouse.move(0, 0)
			if (mode === 'dev') {
				const css = await (await fetch(`${origin}/virtual:stylex.css`)).text()
				// reset must be the first layer declared. Lightning CSS may shorten the
				// order statement to `@layer reset;` when the priority layers follow
				// in order, so check the first @layer rule, not its spelling.
				expect(css.match(/@layer\s+([\w.-]+)/)?.[1]).toBe('reset')
				// A late reset used to outrank StyleX in dev; preserve the adverse arrival order.
				await page.addStyleTag({
					content:
						'@layer reset { button { padding: 0; color: black; background: black; } }',
				})
				await expect(button).toHaveCSS('padding-left', '16px')
				await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
				await expect.poll(surfaceFill).toBe('rgb(18, 52, 86)')
				writeFileSync(
					path.join(cwd, 'src/App.tsx'),
					app.replace('#123456', '#654321'),
				)
				await expect
					.poll(surfaceFill, { timeout: 15000 })
					.toBe('rgb(101, 67, 33)')
				results.hmr = 'passed'
				// One edit proves HMR delivers new StyleX CSS. Restoring the source is only for the
				// preview build; a second hot update right after the first is timing-sensitive
				// and HMR is not a release concern.
				writeFileSync(path.join(cwd, 'src/App.tsx'), app)
			}
			expect(errors).toEqual([])
		} catch (error) {
			// Vite reports dev failures in its overlay and the server log, not to Playwright.
			const overlay = await page
				?.evaluate(
					() =>
						document.querySelector('vite-error-overlay')?.shadowRoot
							?.textContent,
				)
				.catch(() => undefined)
			console.error(
				`Vite overlay (${mode}): ${overlay ?? 'none'}\n\nServer log:\n${log}`,
			)
			throw error
		} finally {
			await browser?.close()
			try {
				process.kill(-server.pid, 'SIGTERM')
			} catch (error) {
				// oxlint-disable-next-line no-unsafe-finally -- a failed server cleanup must stay visible, as in verify-consumers.mjs
				if (error.code !== 'ESRCH') throw error
			}
		}
	}
	expect(results.dev).toEqual(results.preview)
	return results
}
