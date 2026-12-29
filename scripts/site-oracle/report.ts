// The site design oracle's HTML report: one page next to its images in the output folder
// (open it from disk; nothing is fetched). Per scenario × viewport × theme: both sites side by
// side, an onion-skin overlay, the screen's diff heatmap, the failing checks and their crops.
import type { Check } from './compare'

export interface Run {
	scenario: string
	viewport: number
	theme: string
	ff: { url: string; screenshot: string; capturedAt: string }
	glaze: { url: string; screenshot: string }
	diff: string
	screenRatio: number
	errors: string[]
	checks: Check[]
	/** Which pairs FF rendered, for the reach check. */
	ffPresent: Record<string, boolean>
}

interface Report {
	title: string
	meta: Record<string, string>
	verdict: string
	ok: boolean
	health: { label: string; items: string[] }[]
	runs: Run[]
}

const esc = (s: unknown) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')

function tally(checks: Check[], key: (c: Check) => string) {
	const rows = new Map<
		string,
		{ fail: number; declared: number; pass: number }
	>()
	for (const c of checks) {
		const row = rows.get(key(c)) ?? { fail: 0, declared: 0, pass: 0 }
		row[c.status]++
		rows.set(key(c), row)
	}
	return [...rows].sort(
		(a, b) => b[1].fail - a[1].fail || a[0].localeCompare(b[0]),
	)
}

function tallyTable(title: string, checks: Check[], key: (c: Check) => string) {
	const rows = tally(checks, key)
		.map(
			([name, n]) =>
				`<tr><td>${esc(name)}</td><td class="num ${n.fail ? 'bad' : ''}">${n.fail}</td><td class="num">${n.declared}</td><td class="num">${n.pass}</td></tr>`,
		)
		.join('')
	return `<table class="tally"><thead><tr><th>${esc(title)}</th><th>fail</th><th>declared</th><th>pass</th></tr></thead><tbody>${rows}</tbody></table>`
}

function checkRows(checks: Check[]) {
	return checks
		.map(
			(c) =>
				`<tr class="${c.status}"><td>${esc(c.pair)}</td><td>${esc(c.check)}</td><td><code>${esc(c.ff)}</code></td><td><code>${esc(c.glaze)}</code></td><td>${esc(c.note ?? '')}${c.reason ? `<div class="reason">declared: ${esc(c.reason)}</div>` : ''}</td></tr>`,
		)
		.join('')
}

function crops(checks: Check[]) {
	return checks
		.filter((c) => c.images && c.status !== 'pass')
		.map(
			(c) =>
				`<figure class="crop"><figcaption>${esc(c.pair)} · ${esc(c.note)}</figcaption><div class="trio"><img src="${esc(c.images!.ff)}" alt="FF"><img src="${esc(c.images!.glaze)}" alt="Glaze"><img src="${esc(c.images!.diff)}" alt="diff"></div></figure>`,
		)
		.join('')
}

function section(run: Run, index: number) {
	const failing = run.checks.filter((c) => c.status !== 'pass')
	const fails = failing.filter((c) => c.status === 'fail').length
	const id = `${run.scenario} · ${run.viewport} · ${run.theme}`
	return `<details class="run" ${fails ? 'data-failing' : ''}>
<summary><span class="badge ${fails ? 'bad' : 'good'}">${fails ? `${fails} fail` : 'pass'}</span> <b>${esc(id)}</b> <span class="muted">${run.checks.length} checks · screen diff ${(run.screenRatio * 100).toFixed(1)}%</span></summary>
${run.errors.length ? `<ul class="errors">${run.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
<div class="trio screens">
<figure><figcaption>FF · <a href="${esc(run.ff.url)}">${esc(run.ff.url)}</a> · taken ${esc(run.ff.capturedAt.slice(0, 16))}</figcaption><img loading="lazy" src="${esc(run.ff.screenshot)}" alt="FF"></figure>
<figure><figcaption>Glaze · <a href="${esc(run.glaze.url)}">${esc(run.glaze.url)}</a></figcaption><img loading="lazy" src="${esc(run.glaze.screenshot)}" alt="Glaze"></figure>
<figure><figcaption>Diff heatmap (whole screen, informative)</figcaption><img loading="lazy" src="${esc(run.diff)}" alt="diff"></figure>
</div>
<div class="onion" style="--w:${run.viewport}px">
<label>Overlay: FF <input type="range" min="0" max="100" value="50" data-onion="${index}"> Glaze</label>
<div class="stack"><img loading="lazy" src="${esc(run.ff.screenshot)}" alt="FF"><img loading="lazy" class="top" id="onion-${index}" src="${esc(run.glaze.screenshot)}" alt="Glaze" style="opacity:.5"></div>
</div>
${failing.length ? `<table class="checks"><thead><tr><th>pair</th><th>check</th><th>FF</th><th>Glaze</th><th>note</th></tr></thead><tbody>${checkRows(failing)}</tbody></table>` : ''}
${crops(failing)}
</details>`
}

export function renderReport(report: Report) {
	const checks = report.runs.flatMap((run) => run.checks)
	return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(report.title)}</title>
<style>
:root{--bg:#fff;--fg:#1b1b1f;--muted:#6b6b76;--line:#e4e4e8;--bad:#c62828;--good:#2e7d32;--declared:#8a6d00;--code:#f4f4f6}
@media (prefers-color-scheme:dark){:root{--bg:#141417;--fg:#ececf0;--muted:#9a9aa5;--line:#2c2c33;--bad:#ef6b6b;--good:#6fcf73;--declared:#e0c050;--code:#202026}}
*{box-sizing:border-box}body{margin:0;padding:24px 16px 64px;background:var(--bg);color:var(--fg);font:13px/1.5 Inter,system-ui,sans-serif;max-width:1680px;margin-inline:auto}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:28px 0 8px}.muted{color:var(--muted)}
.verdict{font-size:15px;font-weight:600;margin:12px 0}.verdict.bad{color:var(--bad)}.verdict.good{color:var(--good)}
dl.meta{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:8px 0}dl.meta dt{color:var(--muted)}dl.meta dd{margin:0;word-break:break-all}
table{border-collapse:collapse;font-size:12px}th,td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:left;vertical-align:top}
td.num{text-align:right;font-variant-numeric:tabular-nums}td.bad{color:var(--bad);font-weight:600}
.tallies{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
code{background:var(--code);padding:0 4px;border-radius:3px;word-break:break-all;font-size:11px}
tr.fail td:nth-child(2){color:var(--bad)}tr.declared td:nth-child(2){color:var(--declared)}.reason{color:var(--declared)}
details.run{border:1px solid var(--line);border-radius:6px;margin:8px 0;padding:8px 12px}details.run summary{cursor:pointer}
.badge{display:inline-block;min-width:52px;text-align:center;border-radius:4px;padding:0 6px;font-size:11px;font-weight:600;color:#fff}.badge.bad{background:var(--bad)}.badge.good{background:var(--good)}
.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0}.trio img{width:100%;height:auto;border:1px solid var(--line);background:repeating-conic-gradient(#8881 0 25%,transparent 0 50%) 0 0/12px 12px}
figure{margin:0}figcaption{font-size:11px;color:var(--muted);margin-bottom:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.onion .stack{position:relative;width:min(100%,var(--w));margin-top:4px}.onion .stack img{display:block;width:100%;height:auto;border:1px solid var(--line)}.onion .stack img.top{position:absolute;inset:0}
.crop{margin:12px 0}.crop .trio img{width:auto;max-width:100%}
ul.errors{color:var(--bad)}
@media (max-width:700px){.trio{grid-template-columns:1fr}}
</style></head><body>
<h1>${esc(report.title)}</h1>
<dl class="meta">${Object.entries(report.meta)
		.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
		.join('')}</dl>
<p class="verdict ${report.ok ? 'good' : 'bad'}">${esc(report.verdict)}</p>
${report.health
	.filter((h) => h.items.length)
	.map(
		(h) =>
			`<h2>${esc(h.label)}</h2><ul>${h.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`,
	)
	.join('')}
<h2>Baseline</h2>
<div class="tallies">${tallyTable('region', checks, (c) => c.region)}${tallyTable('check', checks, (c) => c.check.split('.')[0]!)}${tallyTable('scenario', checks, (c) => c.scenario)}${tallyTable('viewport · theme', checks, (c) => `${c.viewport} · ${c.theme}`)}</div>
<h2>Pages and states</h2>
<p class="muted">Failing runs first. Pixel crops are shown for failing pixel checks; the whole-screen heatmap is informative (text legitimately differs), the checks are the verdict.</p>
${[...report.runs]
	.map((run, index) => ({ run, index }))
	.sort(
		(a, b) =>
			b.run.checks.filter((c) => c.status === 'fail').length -
			a.run.checks.filter((c) => c.status === 'fail').length,
	)
	.map(({ run, index }) => section(run, index))
	.join('\n')}
<script>
document.addEventListener('input', (e) => {
  const id = e.target.dataset && e.target.dataset.onion
  if (id !== undefined) document.getElementById('onion-' + id).style.opacity = e.target.value / 100
})
</script>
</body></html>`
}
