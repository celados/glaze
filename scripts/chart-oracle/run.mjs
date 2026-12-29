// Chart oracle: runs each case's scenario on the reference (the migrated React chart in the
// showcase) and on Glaze (its Storybook story), then compares settled frames pixel by pixel and
// the per-frame motion of the hover parts. Plan: docs/charts/port-plan.md#acceptance-the-oracle.
//
//   bun run chart:oracle [case-id-or-prefix...] [--theme light|dark|both] [--self]
//                        [--shard i/n [--weights <w>] [--run <id>]]
//
// --self runs the reference against itself: the noise floor the tolerances are set from.
// --shard i/n runs the i-th of n deterministic, disjoint slices of the selected (case, theme)
// pairs; --weights balances them by the last run's durations; --run <id> pushes the summary to
// refs/chart-oracle/<id>/<i> on origin. Shards come from `bun run chart:oracle:shard dispatch <n>`
// and are merged by `chart:oracle:shard collect <id>`; check a machine first with
// `bun run chart:oracle:doctor`. Rules: docs/charts/solid-translation.md#sharded-whole-runs.
// Output: .scratch/chart-oracle/<case>/<theme>/{ref,glaze,diff}-<shot>.png, report.json; a
// one-line verdict per case and a failure list; a last `CHART-ORACLE-SUMMARY {json}` line
// (run, sha, shard, plan, per-pair verdicts and durations) for the merge; exit 1 when anything
// fails, 3 when --run could not publish.
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

import { ensureStorybook } from '../storybook-server.mjs'
import { worktreeRoot } from '../worktree.mjs'
import { compareHost, compareTraces, TOLERANCE } from './compare.mjs'
import { effectUiUrl, ensureEffectUi } from './effect-ui.mjs'
import { motionContract } from './motion-contract.mjs'
import {
	decodeWeights,
	parseShard,
	planShards,
	publishSummary,
	SUMMARY_PREFIX,
	writeDurations,
} from './shard.mjs'
import { ensureShowcase, oracleRoute } from './showcase.mjs'
import { STARTUP_CLOCK } from './startup-clock.mjs'

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		theme: { type: 'string', default: 'both' },
		self: { type: 'boolean', default: false },
		cases: { type: 'string' },
		shard: { type: 'string' },
		weights: { type: 'string' },
		run: { type: 'string' },
	},
})
const usage = (message) => {
	console.error(message)
	process.exit(2)
}
let shardSpec = { index: 1, count: 1 }
let weights = null
try {
	if (values.shard !== undefined) shardSpec = parseShard(values.shard)
	if (values.weights !== undefined) weights = decodeWeights(values.weights)
} catch (e) {
	usage(String(e.message ?? e))
}
if (values.weights !== undefined && values.shard === undefined)
	usage('--weights only applies with --shard')
if (
	values.run !== undefined &&
	(values.shard === undefined || !/^[\w-]+$/.test(values.run))
)
	usage(
		'--run <id> (from `chart:oracle:shard dispatch`) only applies with --shard',
	)

const casesDir = path.join(worktreeRoot, 'verification/charts/oracle/cases')
const all = []
const caseFiles = values.cases
	? [path.resolve(worktreeRoot, values.cases)]
	: readdirSync(casesDir)
			.filter((f) => f.endsWith('.ts'))
			.sort()
			.map((f) => path.join(casesDir, f))
for (const file of caseFiles) {
	const mod = await import(file)
	all.push(...mod.cases)
}
const selected = positionals.length
	? all.filter((c) => positionals.some((q) => c.id === q || c.id.startsWith(q)))
	: all
if (selected.length === 0) {
	console.error(
		`no case matches ${positionals.join(' ')}; cases: ${all.map((c) => c.id).join(', ')}`,
	)
	process.exit(2)
}

const themes = values.theme === 'both' ? ['light', 'dark'] : [values.theme]
const allPairs = selected.flatMap((c) =>
	themes.map((theme) => ({ case: c.id, theme })),
)
const plan = planShards(allPairs, shardSpec.count, weights)
const mine = new Set(
	plan.shards[shardSpec.index - 1].map((p) => `${p.case}|${p.theme}`),
)
if (mine.size === 0) {
	console.error(
		`shard ${values.shard} has no cases: ${allPairs.length} pairs over ${shardSpec.count} shards`,
	)
	process.exit(2)
}
const pairs = selected.flatMap((c) =>
	themes
		.filter((theme) => mine.has(`${c.id}|${theme}`))
		.map((theme) => ({ c, theme })),
)
if (values.shard !== undefined)
	console.log(
		`shard ${values.shard}: ${pairs.length} of ${allPairs.length} pairs, plan ${plan.id}`,
	)
const git = (...args) =>
	execFileSync('git', args, { cwd: worktreeRoot, encoding: 'utf8' }).trim()
// Checked before and after the run: Storybook hot-reloads, so a change during the run is run.
const treeState = () => ({
	sha: git('rev-parse', 'HEAD'),
	dirty: git('status', '--porcelain', '--untracked-files=normal') !== '',
})
const before = treeState()

if (pairs.some(({ c }) => !c.referenceUrl)) await ensureShowcase()
if (pairs.some(({ c }) => c.referenceUrl?.startsWith(effectUiUrl)))
	await ensureEffectUi()
const sb = values.self ? null : await ensureStorybook()

const refSel = (s) => (typeof s === 'string' ? s : s.ref)
const glSel = (s) => (typeof s === 'string' ? glazeSelector(s) : s.glaze)

const sides = (c, theme) => {
	const host = c.host ?? '[data-bkm-kit]'
	const defaultRefPrefix = c.referenceUrl?.startsWith(effectUiUrl)
		? 'effect'
		: 'bkm'
	const prefixes = c.prefixes ?? { ref: defaultRefPrefix, glaze: 'gc' }
	const refSide = {
		url: c.referenceUrl ?? oracleRoute(c.id),
		host: refSel(host),
		prefix: prefixes.ref,
		focusTarget: c.focusTarget ? refSel(c.focusTarget) : null,
		probes: Object.fromEntries(
			Object.entries(c.probes).map(([k, sel]) => [k, refSel(sel)]),
		),
	}
	return {
		ref: refSide,
		glaze: values.self
			? refSide
			: {
					url: `${sb.url}/iframe.html?id=${c.story}&viewMode=story&globals=theme:${theme}`,
					host: glSel(host),
					prefix: prefixes.glaze,
					focusTarget: c.focusTarget ? glSel(c.focusTarget) : null,
					probes: Object.fromEntries(
						Object.entries(c.probes).map(([k, sel]) => [k, glSel(sel)]),
					),
				},
	}
}

/** Glaze renames the reference's `bkm` prefix to `gc`; TanStack's own classes are shared. */
function glazeSelector(sel) {
	return sel.replaceAll('bkm-', 'gc-').replaceAll('data-bkm', 'data-gc')
}

// In-page driver and sampler. Pointer input is synthesized once per animation frame (the
// charts listen to pointer events and never check isTrusted), so both sides get the same input on
// the same frame and a trace row is indexed by frame, not by wall time. Each frame dispatches
// first, then samples every probe's box relative to the chart host with its effective opacity.
const SAMPLER = `
// Frame clock: JS motion (springs, TanStack motion) reads performance.now() or the rAF timestamp;
// both are quantized to whole 1/60 s frames, so a late frame does not change a spring's path.
// While a trace runs, every rAF step advances frameTime by exactly 1/60 s and shifts active
// document-timeline animations' startTime by any excess wall time (tl - prevTl - FRAME), keeping
// CSS transitions/animations and WAAPI locked to the same 1/60 s grid even across dropped frames
// without pausing them (preserving playState === 'running').
{
  const realNow = performance.now.bind(performance)
  const realRaf = window.requestAnimationFrame.bind(window)
  const FRAME = 1000 / 60
  const rawStart = Object.getOwnPropertyDescriptor(Animation.prototype, 'startTime')
  let base = null, frameTime = null, frameTs = null, prevTl = null, drift = 0, tracing = false
  if (rawStart?.get && rawStart?.set) {
    Object.defineProperty(Animation.prototype, 'startTime', {
      configurable: true,
      get() {
        const v = rawStart.get.call(this)
        return tracing && v !== null && this.timeline === document.timeline ? Number(v) - drift : v
      },
      set(v) {
        const next = tracing && v !== null && this.timeline === document.timeline ? Number(v) + drift : v
        rawStart.set.call(this, next)
      },
    })
  }
  const frameOf = (ts) => { if (base === null) base = ts; return base + Math.round((ts - base) / FRAME) * FRAME }
  const syncFrame = (ts) => {
    if (ts === frameTs) return
    frameTs = ts
    const tl = Number(document.timeline.currentTime)
    if (tracing && prevTl !== null) {
      frameTime += FRAME
      const extra = (tl - prevTl) - FRAME
      drift = tl - frameTime
      if (Math.abs(extra) > 0.01 && rawStart?.get && rawStart?.set) {
        for (const a of document.getAnimations({ subtree: true })) {
          if (a.timeline !== document.timeline) continue
          const st = rawStart.get.call(a)
          if (st === null) continue
          const end = Number(a.effect?.getComputedTiming().endTime ?? 0)
          if (a.playState === 'running' || (a.playState === 'finished' && prevTl - Number(st) < end)) {
            rawStart.set.call(a, Number(st) + extra)
          }
        }
      }
    } else {
      const q = frameOf(ts)
      frameTime = frameTime === null ? q : Math.max(frameTime, q)
      drift = tracing ? tl - frameTime : 0
    }
    prevTl = tl
  }
  window.requestAnimationFrame = (cb) => realRaf((ts) => { syncFrame(ts); cb(frameTime) })
  performance.now = () => (frameTime === null ? realNow() : (tracing ? frameTime : Math.max(frameTime, frameOf(realNow()) - FRAME)))
  window.__oracleClock = (on) => { tracing = on; prevTl = null; if (!on) drift = 0 }
}
window.__oracle = {
  last: null, rows: null,
  chain(el) { const c = []; for (let n = el; n; n = n.parentElement) c.push(n); return c },
  fire(el, type, x, y, bubbles) {
    const init = { bubbles, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 0 }
    el.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, init) : new MouseEvent(type, init))
  },
  point(x, y) {
    const next = document.elementFromPoint(x, y) || document.body
    const prev = this.last
    if (next !== prev) {
      const a = prev ? this.chain(prev) : [], b = this.chain(next)
      if (prev) { this.fire(prev, 'pointerout', x, y, true); this.fire(prev, 'mouseout', x, y, true) }
      for (const el of a) if (!b.includes(el)) { this.fire(el, 'pointerleave', x, y, false); this.fire(el, 'mouseleave', x, y, false) }
      this.fire(next, 'pointerover', x, y, true); this.fire(next, 'mouseover', x, y, true)
      for (const el of b.slice().reverse()) if (!a.includes(el)) { this.fire(el, 'pointerenter', x, y, false); this.fire(el, 'mouseenter', x, y, false) }
      this.last = next
    }
    this.fire(next, 'pointermove', x, y, true); this.fire(next, 'mousemove', x, y, true)
  },
  sample(host, probes) {
    const h = document.querySelector(host)
    if (!h) return
    const hb = h.getBoundingClientRect(); const row = { t: this.rows.length * 1000 / 60 }
    for (const [name, sel] of Object.entries(probes)) {
      const [outer, ...shadow] = sel.split(' >>> ')
      let els = [...h.querySelectorAll(outer)].concat([...document.querySelectorAll(outer)].filter((e) => !h.contains(e)))
      for (const part of shadow) {
        els = els.flatMap((el) => [...(el.shadowRoot?.querySelectorAll(part) ?? [])])
      }
      row[name] = els.map((el) => {
        const b = el.getBoundingClientRect()
        let o = 1
        for (let n = el; n && n !== document.documentElement; n = n.parentElement ?? (n.getRootNode() instanceof ShadowRoot ? n.getRootNode().host : null)) o *= Number(getComputedStyle(n).opacity)
        const vis = el.checkVisibility({ visibilityProperty: true }) && b.width + b.height > 0
        return vis ? [b.x - hb.x, b.y - hb.y, b.width, b.height, o] : null
      })
    }
    this.rows.push(row)
  },
  // points: one [x, y] (client px), ['key', name], ['focus', selector], ['click', selector] or null (no input) per frame; trace: sample each frame.
  run(host, probes, points, trace) {
    if (trace) { this.rows = []; window.__oracleClock(true) }
    return new Promise((resolve) => {
      let i = 0
      const tick = () => {
        // Capture the pre-input pose so an immediate update is visible in the trace.
        if (trace && i === 0) this.sample(host, probes)
        const p = points[i]
        if (p && p[0] === 'focus') {
          ;(document.querySelector(p[1]) || (p[2] && document.querySelector(p[2])))?.focus()
        } else if (p && p[0] === 'click') {
          const el = document.querySelector(p[1])
          if (el) { el.focus?.(); el.click() }
        } else if (p && typeof p[0] === 'string') {
          const el = document.activeElement || document.body
          for (const type of ['keydown', 'keyup']) el.dispatchEvent(new KeyboardEvent(type, { key: p[1], code: p[1], bubbles: true, cancelable: true, composed: true }))
        } else if (p) this.point(p[0], p[1])
        if (trace) this.sample(host, probes)
        if (++i < points.length) requestAnimationFrame(tick)
        else { if (trace) window.__oracleClock(false); resolve(trace ? this.rows : null) }
      }
      requestAnimationFrame(tick)
    })
  },
}`

async function hostBox(page, side) {
	const box = await page.locator(side.host).first().boundingBox()
	if (!box) throw new Error(`no chart host ${side.host} at ${side.url}`)
	return box
}

/** The host's data attributes and inline custom properties, by name, normalizing ONLY this side's legitimate prefix. */
const hostContract = ([sel, prefix]) => {
	const h = document.querySelector(sel)
	if (!h) return ['<no host>']
	const dataRe = new RegExp(`^data-${prefix}-`)
	const varRe = new RegExp(`^--${prefix}-`)
	const norm = (n) => n.replace(dataRe, 'data-*-').replace(varRe, '--*-')
	const names = [...h.attributes]
		.map((a) => a.name)
		.filter((n) => n.startsWith('data-'))
		.map(norm)
	for (let i = 0; i < h.style.length; i++)
		if (h.style[i].startsWith('--')) names.push(norm(h.style[i]))
	return [...new Set(names)].sort()
}

const at = (box, [fx, fy]) => [box.x + box.width * fx, box.y + box.height * fy]

/** Waits until two consecutive screenshots of the box match (springs, tweens and CSS done). */
// Generous: parallel batches share the machine and the showcase dev server, and a frame that
// never stops changing (a real failure) is still caught.
async function settle(page, timeout = 25000) {
	const box = page.locator('.oracle-box').first()
	const end = Date.now() + timeout
	let prev = await box.screenshot({ animations: 'allow' })
	await page.waitForTimeout(250)
	while (Date.now() < end) {
		const next = await box.screenshot({ animations: 'allow' })
		if (prev.equals(next)) return true
		prev = next
		await page.waitForTimeout(150)
	}
	return false
}

async function runSide(browser, theme, side, c, outDir, tag) {
	const context = await browser.newContext({
		viewport: { width: 1000, height: 800 },
		deviceScaleFactor: 2,
		colorScheme: theme,
		reducedMotion: c.reducedMotion ?? 'no-preference',
	})
	try {
		return await runSideIn(context, side, c, outDir, tag)
	} finally {
		await context.close()
	}
}

async function runSideIn(context, side, c, outDir, tag) {
	await context.addInitScript(
		(c.startupClock === 'frozen' ? STARTUP_CLOCK : '') + SAMPLER,
	)
	const page = await context.newPage()
	const errors = []
	page.on('pageerror', (e) => errors.push(String(e.message ?? e)))
	page.on('console', (m) => {
		// A missing favicon or analytics script is the page's, not the chart's.
		if (m.type() === 'error' && !m.text().startsWith('Failed to load resource'))
			errors.push(m.text())
	})
	await page.goto(side.url, { waitUntil: 'networkidle', timeout: 180000 })
	await page.locator(side.host).first().waitFor({ timeout: 60000 })
	await page.evaluate(() => document.fonts.ready)
	if (c.startupClock === 'frozen')
		await page.evaluate(() => window.__releaseStartup())
	// The CSS keys some states on `.ts-chart-surface:hover` (tooltip visibility), which synthetic
	// events cannot set: DevTools forces the pseudo-class while the synthetic pointer is inside.
	const cdp = await context.newCDPSession(page)
	await cdp.send('DOM.enable')
	await cdp.send('CSS.enable')
	let hovered = false
	const forceHover = async (on) => {
		if (on === hovered) return
		const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
		const { nodeId } = await cdp.send('DOM.querySelector', {
			nodeId: root.nodeId,
			selector: `${side.host} .ts-chart-surface`,
		})
		if (nodeId)
			await cdp.send('CSS.forcePseudoState', {
				nodeId,
				forcedPseudoClasses: on ? ['hover'] : [],
			})
		hovered = on
	}
	const shots = {}
	const traces = {}
	const entrances = {}
	const unsettled = []
	const hosts = {}
	const resolveTarget = (sel) =>
		tag === 'ref' || values.self ? refSel(sel) : glSel(sel)
	for (const step of c.steps) {
		const box = await hostBox(page, side)
		if (step.settle) {
			if (!(await settle(page)))
				unsettled.push(
					`before shot ${c.steps.slice(c.steps.indexOf(step)).find((x) => x.shot)?.shot ?? 'end'}`,
				)
		} else if (step.entrance) {
			const targetSel = resolveTarget(step.entrance.target)
			const info = await page.evaluate(
				([replaySel, target]) =>
					new Promise((resolve) => {
						const btn = document.querySelector(replaySel)
						if (!btn) {
							resolve(null)
							return
						}
						const prevEl = document.querySelector(target)
						btn.click()
						const deadline = performance.now() + 2000
						const poll = () => {
							const el = document.querySelector(target)
							const anims = el && el !== prevEl ? el.getAnimations() : []
							if (anims.length > 0) {
								const anim = anims[0]
								anim.pause()
								window.__oracleEntranceAnim = anim
								const timing = anim.effect?.getTiming()
								const META = new Set([
									'offset',
									'computedOffset',
									'composite',
									'easing',
								])
								const keyframes = (anim.effect?.getKeyframes() ?? []).map(
									(kf) => {
										const props = {}
										for (const [k, v] of Object.entries(kf))
											if (!META.has(k)) props[k] = v
										return { offset: kf.computedOffset, props }
									},
								)
								resolve({
									duration: Number(timing?.duration ?? 0),
									easing: String(timing?.easing ?? ''),
									keyframes,
								})
								return
							}
							if (performance.now() > deadline) {
								resolve(null)
								return
							}
							requestAnimationFrame(poll)
						}
						requestAnimationFrame(poll)
					}),
				[step.entrance.replay, targetSel],
			)
			entrances[step.entrance.name] = info
			if (info) {
				for (const frac of step.entrance.at) {
					await page.evaluate(
						(t) =>
							new Promise((r) => {
								window.__oracleEntranceAnim.currentTime = t
								requestAnimationFrame(() => requestAnimationFrame(r))
							}),
						info.duration * frac,
					)
					const shotName = `${step.entrance.name}-${Math.round(frac * 100)}`
					const file = path.join(outDir, `${tag}-${shotName}.png`)
					await page
						.locator('.oracle-box')
						.first()
						.screenshot({ path: file, animations: 'allow' })
					shots[shotName] = file
					hosts[shotName] = await page.evaluate(hostContract, [
						side.host,
						side.prefix,
					])
				}
				await page.evaluate(() => {
					window.__oracleEntranceAnim?.finish()
					window.__oracleEntranceAnim = null
				})
			}
		} else if (step.shot) {
			if (step.showFocus) {
				await page.evaluate(() =>
					document
						.querySelector('.oracle-box')
						?.setAttribute('data-show-focus', ''),
				)
			}
			const file = path.join(outDir, `${tag}-${step.shot}.png`)
			await page
				.locator('.oracle-box')
				.first()
				.screenshot({ path: file, animations: 'allow' })
			if (step.showFocus) {
				await page.evaluate(() =>
					document
						.querySelector('.oracle-box')
						?.removeAttribute('data-show-focus'),
				)
			}
			shots[step.shot] = file
			hosts[step.shot] = await page.evaluate(hostContract, [
				side.host,
				side.prefix,
			])
		} else {
			const frames = (ms) => Math.max(1, Math.round(ms / (1000 / 60)))
			const points = []
			if (step.hover) points.push(at(box, step.hover))
			if (step.path) {
				const { from, to, ms } = step.path
				const n = frames(ms)
				for (let i = 0; i <= n; i++) {
					const f = i / n
					points.push(
						at(box, [
							from[0] + (to[0] - from[0]) * f,
							from[1] + (to[1] - from[1]) * f,
						]),
					)
				}
			}
			if (step.leave)
				points.push([box.x + box.width / 2, box.y + box.height + 120])
			if (step.hover || step.path) await forceHover(true)
			if (step.leave) await forceHover(false)
			// Traced clicks run in-page on frame 0 of the frame clock so Playwright's click-to-evaluate IPC
			// latency cannot shift a click-triggered transition beyond the shared frame shift tolerance.
			if (step.click) {
				if (step.trace) points.push(['click', step.click])
				else await page.locator(step.click).click()
			}
			let expectedFocusSel = null
			if (step.focus) {
				// A trusted key that moves nothing puts the page in keyboard modality, so the in-page focus (on the frame clock) matches :focus-visible.
				await page.keyboard.press('Shift')
				if (typeof step.focus !== 'boolean') {
					expectedFocusSel = resolveTarget(step.focus)
					points.push(['focus', expectedFocusSel])
				} else if (side.focusTarget) {
					expectedFocusSel = side.focusTarget
					points.push(['focus', expectedFocusSel])
				} else {
					points.push([
						'focus',
						`${side.host} svg.ts-chart`,
						`${side.host} > svg[tabindex]`,
					])
				}
			}
			// Keys are synthesized in-page on the frame clock too (the charts read keydown on the focused host).
			if (step.key) points.push(['key', step.key])
			for (let i = frames(step.tail ?? 0); i > 0; i--) points.push(null)
			const probes = step.probes
				? Object.fromEntries(step.probes.map((k) => [k, side.probes[k]]))
				: side.probes
			const rows = await page.evaluate(
				([h, p, pts, tr]) => window.__oracle.run(h, p, pts, tr),
				[side.host, probes, points, Boolean(step.trace)],
			)
			if (expectedFocusSel) {
				const focused = await page.evaluate((sel) => {
					const el = document.querySelector(sel)
					return Boolean(el) && document.activeElement === el
				}, expectedFocusSel)
				if (!focused) {
					errors.push(
						`focus step: document.activeElement did not match ${expectedFocusSel}`,
					)
				}
			}
			if (step.trace)
				traces[step.trace] = {
					rows,
					probes: Object.keys(probes),
					strict: Boolean(step.probes),
					staticReason: step.staticReason,
				}
		}
	}
	return { shots, traces, entrances, errors, unsettled, hosts }
}

function diffPng(a, b, out) {
	const A = PNG.sync.read(a)
	const B = PNG.sync.read(b)
	if (A.width !== B.width || A.height !== B.height) {
		return {
			size: [`${A.width}x${A.height}`, `${B.width}x${B.height}`],
			ratio: 1,
		}
	}
	const D = new PNG({ width: A.width, height: A.height })
	const n = pixelmatch(A.data, B.data, D.data, A.width, A.height, {
		threshold: 0.1,
		includeAA: false,
	})
	writeFileSync(out, PNG.sync.write(D))
	return { pixels: n, ratio: n / (A.width * A.height) }
}

const { readFileSync } = await import('node:fs')
// Software rasterization: with the GPU, Chrome flips single anti-aliased pixels between two
// screenshots of an unchanged frame, so `settle` never sees two equal frames under load
// (measured on ring/radar: 4/4 sessions jitter with the GPU, 0/4 without).
// Main-thread animations: with threaded animations, Chromium hands opacity/transform CSS
// transitions and WAAPI animations to the compositor thread and waits for an async
// NotifyAnimationStarted ack, so `pending` resolves either on the creation frame or one frame
// later; disabling threaded animations resolves `startTime` synchronously at commit on the main
// thread so both sides start animations on the same frame.
const browser = await chromium.launch({
	channel: 'chromium',
	args: ['--disable-gpu', '--disable-threaded-animation'],
})
async function runPair(c, theme, outDir) {
	mkdirSync(outDir, { recursive: true })
	const s = sides(c, theme)
	const ref = await runSide(browser, theme, s.ref, c, outDir, 'ref')
	const gl = await runSide(browser, theme, s.glaze, c, outDir, 'glaze')
	const report = {
		case: c.id,
		theme,
		self: values.self,
		errors: { ref: ref.errors, glaze: gl.errors },
		unsettled: { ref: ref.unsettled, glaze: gl.unsettled },
		entrances: {},
		shots: {},
		traces: {},
	}
	const fails = []
	if (ref.errors.length) fails.push(`reference errors: ${ref.errors[0]}`)
	if (gl.errors.length) fails.push(`glaze errors: ${gl.errors[0]}`)
	if (ref.unsettled.length)
		fails.push(`reference never settled ${ref.unsettled.join(', ')}`)
	if (gl.unsettled.length)
		fails.push(`glaze never settled ${gl.unsettled.join(', ')}`)
	for (const [name, refEnt] of Object.entries(ref.entrances)) {
		const glEnt = gl.entrances[name] ?? null
		const ok =
			refEnt !== null &&
			glEnt !== null &&
			refEnt.duration === glEnt.duration &&
			refEnt.easing === glEnt.easing &&
			JSON.stringify(refEnt.keyframes) === JSON.stringify(glEnt.keyframes)
		report.entrances[name] = { ok, ref: refEnt, glaze: glEnt }
		if (!ok && !c.accepted?.[`entrance:${name}`]) {
			if (!refEnt)
				fails.push(`entrance ${name}: missing WAAPI animation on reference`)
			else if (!glEnt)
				fails.push(`entrance ${name}: missing WAAPI animation on glaze`)
			else
				fails.push(
					`entrance ${name}: timing/keyframes mismatch (ref ${refEnt.duration}ms ${refEnt.easing} vs glaze ${glEnt.duration}ms ${glEnt.easing})`,
				)
		}
	}
	for (const [name, file] of Object.entries(ref.shots)) {
		const other = gl.shots[name]
		const d = other
			? diffPng(
					readFileSync(file),
					readFileSync(other),
					path.join(outDir, `diff-${name}.png`),
				)
			: { missing: true, ratio: 1 }
		report.shots[name] = d
		const h = compareHost(ref.hosts[name] ?? [], gl.hosts[name] ?? [])
		report.shots[name].host = h
		if (!h.ok && !c.accepted?.[`host:${name}`])
			fails.push(
				`host ${name}: missing ${h.missing.join(' ') || '-'}; extra ${h.extra.join(' ') || '-'}`,
			)
		if (d.ratio > TOLERANCE.pixelRatio && !c.accepted?.[name])
			fails.push(
				`shot ${name}: ${d.size ? `size ${d.size.join(' vs ')}` : `${(d.ratio * 100).toFixed(2)}% pixels`}`,
			)
	}
	for (const [name, trace] of Object.entries(ref.traces)) {
		const { moves, error } = motionContract(trace)
		if (error) fails.push(`trace ${name}: ${error}`)
		const r = compareTraces(
			trace.rows,
			gl.traces[name]?.rows ?? [],
			trace.probes,
			trace.strict,
		)
		report.traces[name] = {
			...r,
			referenceMoves: moves,
			staticReason: trace.staticReason,
		}
		if (!r.ok && !c.accepted?.[name]) fails.push(`trace ${name}: ${r.summary}`)
	}
	writeFileSync(
		path.join(outDir, 'report.json'),
		JSON.stringify(report, null, 2),
	)
	// Raw per-frame rows, for reading a failing part frame by frame.
	writeFileSync(
		path.join(outDir, 'traces.json'),
		JSON.stringify({ ref: ref.traces, glaze: gl.traces }),
	)
	return fails
}

const results = []
const failed = []
const wallStart = Date.now()
try {
	for (const { c, theme } of pairs) {
		const pairStart = Date.now()
		const outDir = path.join(worktreeRoot, '.scratch/chart-oracle', c.id, theme)
		let fails
		try {
			fails = await runPair(c, theme, outDir)
		} catch (e) {
			// One broken case is a failing pair, not a lost shard.
			fails = [`exception: ${String(e?.message ?? e).split('\n')[0]}`]
		}
		const rel = path.relative(worktreeRoot, outDir)
		results.push({
			case: c.id,
			theme,
			ok: fails.length === 0,
			ms: Date.now() - pairStart,
		})
		if (fails.length) {
			failed.push({ case: c.id, theme, reasons: fails })
			console.log(`FAIL ${c.id} ${theme} (${rel})`)
			for (const f of fails) console.log(`  - ${f}`)
		} else {
			console.log(`ok   ${c.id} ${theme}`)
		}
	}
} finally {
	await browser.close()
}
const whole =
	positionals.length === 0 && !values.cases && values.theme === 'both'
// A serial whole run records the durations the next `shard.mjs dispatch` balances by; shards are
// merged first (`shard.mjs merge` records them).
if (whole && !values.self && values.shard === undefined) writeDurations(results)
const after = treeState()
const summary = {
	run: values.run ?? null,
	sha: before.sha,
	dirty: before.dirty || after.dirty || after.sha !== before.sha,
	self: values.self,
	whole,
	shard: shardSpec,
	plan: plan.id,
	total: allPairs.length,
	passed: results.length - failed.length,
	failed: failed.length,
	failures: failed,
	results,
	wallMs: Date.now() - wallStart,
}
// The summary stays the last stdout line (shard.mjs reads a log's last line).
let published = true
if (values.run !== undefined) {
	try {
		console.log(`published ${publishSummary(summary, { cwd: worktreeRoot })}`)
	} catch (e) {
		console.error(`could not publish the summary: ${String(e?.message ?? e)}`)
		published = false
	}
}
console.log(`${SUMMARY_PREFIX}${JSON.stringify(summary)}`)
process.exit(published ? (failed.length ? 1 : 0) : 3)
