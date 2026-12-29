// report.json and a self-contained report.html: findings by severity then
// size, each with its before/after images and numbers, then what did not pair.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const esc = (s) =>
	String(s ?? '').replace(
		/[&<>"]/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
	)

/** Embed major images; link minor ones (relative to the run directory). */
function image(file, dir, embed) {
	if (!file || !existsSync(file)) return ''
	if (!embed) return esc(path.relative(dir, file))
	const type = file.endsWith('.png') ? 'image/png' : 'image/jpeg'
	return `data:${type};base64,${readFileSync(file).toString('base64')}`
}

export function writeReport(dir, run) {
	const order = { major: 0, minor: 1 }
	run.findings.sort(
		(a, b) =>
			order[a.severity] - order[b.severity] ||
			b.size - a.size ||
			a.page.localeCompare(b.page),
	)
	run.findings.forEach((f, i) => (f.id = `F${i + 1}`))
	const rel = (f) => (f ? path.relative(dir, f) : f)
	const json = {
		...run,
		findings: run.findings.map((f) => ({
			...f,
			images:
				f.images &&
				Object.fromEntries(
					Object.entries(f.images).map(([k, v]) => [k, rel(v)]),
				),
		})),
	}
	writeFileSync(path.join(dir, 'report.json'), JSON.stringify(json, null, 2))

	const counts = { major: 0, minor: 0 }
	for (const f of run.findings) counts[f.severity]++
	const byKind = {}
	for (const f of run.findings)
		byKind[`${f.severity} ${f.kind}`] =
			(byKind[`${f.severity} ${f.kind}`] ?? 0) + 1

	const card = (f) => {
		const embed = f.severity === 'major'
		const img = (k) => image(f.images?.[k], dir, embed)
		const before = img('before')
		const after = img('after')
		const diff = img('diff')
		return `<article class="f ${f.severity}" id="${f.id}" data-kind="${esc(f.kind)}">
<header><span class="sev">${f.severity}</span><span class="kind">${esc(f.kind)}</span><b>${esc(f.page)}</b> <span class="vp">${esc(f.viewport)}</span> <a href="#${f.id}">${f.id}</a></header>
<p class="sym">${esc(f.symptom)}</p>${f.target ? `<p class="tgt">${esc(f.target)}</p>` : ''}
<div class="shots"><figure><figcaption>before</figcaption>${before ? `<img loading="lazy" src="${before}">` : '<i>none</i>'}</figure>
<figure><figcaption>after${diff ? ' <label><input type="checkbox" class="dt"> diff</label>' : ''}</figcaption><div class="ov">${after ? `<img loading="lazy" src="${after}">` : '<i>none</i>'}${diff ? `<img class="diff" loading="lazy" src="${diff}">` : ''}</div></figure></div>
${f.metrics ? `<details><summary>numbers</summary><pre>${esc(JSON.stringify(f.metrics, null, 1))}</pre></details>` : ''}
</article>`
	}
	const list = (items) =>
		items.length
			? `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
			: '<p>none</p>'
	const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Compare report</title><style>
:root{--bg:#fff;--fg:#111;--mut:#666;--line:#ddd;--maj:#c62828;--min:#9a6b00;--card:#fafafa}
@media (prefers-color-scheme:dark){:root{--bg:#141414;--fg:#eee;--mut:#999;--line:#333;--maj:#ff6b6b;--min:#e0b050;--card:#1c1c1c}}
body{margin:0;padding:16px;background:var(--bg);color:var(--fg);font:14px/1.45 system-ui,sans-serif}
h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:24px 0 8px}
.sum{color:var(--mut)}.sum b{color:var(--fg)}
.bar{position:sticky;top:0;background:var(--bg);padding:8px 0;border-bottom:1px solid var(--line);display:flex;gap:12px;flex-wrap:wrap;z-index:2}
.f{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:12px 0}
.f header{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.f header a{margin-left:auto;color:var(--mut)}
.sev{font-weight:700;text-transform:uppercase;font-size:11px}.major .sev{color:var(--maj)}.minor .sev{color:var(--min)}
.kind{font-size:12px;border:1px solid var(--line);border-radius:4px;padding:0 4px}.vp,.tgt{color:var(--mut)}
.sym{margin:6px 0 2px;font-weight:600}.tgt{margin:0 0 6px;font-size:12px}
.shots{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0;min-width:0}figcaption{font-size:12px;color:var(--mut)}
.shots img{width:100%;border:1px solid var(--line);display:block}.ov{position:relative}.ov .diff{position:absolute;inset:0;display:none;border:0;mix-blend-mode:multiply}
.ov.on .diff{display:block}pre{font-size:11px;overflow:auto;max-height:320px}
@media (max-width:700px){.shots{grid-template-columns:1fr}}
</style></head><body>
<h1>Before/after comparison</h1>
<p class="sum">before <b>${esc(run.before)}</b> · after <b>${esc(run.after)}</b> · ${run.pairs} page pair(s) × ${run.viewports.join(', ')} · ${(run.durationMs / 60000).toFixed(1)} min<br>
<b>${counts.major}</b> major · <b>${counts.minor}</b> minor · ${Object.entries(
		byKind,
	)
		.map(([k, v]) => `${esc(k)} ${v}`)
		.join(' · ')}</p>
<div class="bar"><label><input type="checkbox" id="minors" checked> show minor</label><label>kind <select id="kind"><option value="">all</option>${[...new Set(run.findings.map((f) => f.kind))].map((k) => `<option>${esc(k)}</option>`).join('')}</select></label><a href="#unmatched">unmatched</a></div>
<h2>Findings</h2>
${run.findings.map(card).join('\n')}
<h2 id="unmatched">Unmatched</h2>
<h3>Pages only before (${run.unmatched.before.length})</h3>${list(run.unmatched.before)}
<h3>Pages only after (${run.unmatched.after.length})</h3>${list(run.unmatched.after)}
<h3>Targets without a partner (${run.unmatchedTargets.length})</h3>${list(run.unmatchedTargets.map((u) => `${u.page} [${u.viewport}] ${u.side}: ${u.kind} ${u.role} "${u.name}"`))}
<script>
const apply=()=>{const m=document.getElementById('minors').checked,k=document.getElementById('kind').value;for(const a of document.querySelectorAll('.f'))a.style.display=(!m&&a.classList.contains('minor'))||(k&&a.dataset.kind!==k)?'none':''}
document.getElementById('minors').onchange=apply;document.getElementById('kind').onchange=apply
for(const c of document.querySelectorAll('.dt'))c.onchange=()=>c.closest('figure').querySelector('.ov').classList.toggle('on',c.checked)
</script></body></html>`
	writeFileSync(path.join(dir, 'report.html'), html)
	return counts
}
