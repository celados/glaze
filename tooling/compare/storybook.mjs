// Page source for two Storybook builds: list both `index.json` files and pair
// stories by id, then (for stories renamed between the builds) by review case
// (`parameters.fluid.case` + `.mode`, read from the preview's story store),
// only where a case key leaves exactly one unpaired story on each side.

/** Is `base` a Storybook (serves an index.json with entries)? */
export async function isStorybook(base) {
	try {
		const response = await fetch(`${base}/index.json`)
		if (!response.ok) return false
		const json = await response.json()
		return !!json?.entries
	} catch {
		return false
	}
}

async function stories(base) {
	const json = await (await fetch(`${base}/index.json`)).json()
	return Object.values(json.entries)
		.filter((e) => e.type === 'story')
		.map((e) => ({ id: e.id, title: `${e.title} / ${e.name}` }))
}

/** `{ id: caseKey }` from the preview store (every CSF file loaded). */
async function caseKeys(browser, base, anyId) {
	const page = await browser.newPage()
	try {
		await page.goto(`${base}/iframe.html?id=${anyId}&viewMode=story`, {
			timeout: 30_000,
		})
		await page.waitForFunction(
			() => window.__STORYBOOK_PREVIEW__?.storyStoreValue,
			null,
			{ timeout: 30_000 },
		)
		return await page.evaluate(async () => {
			const store = window.__STORYBOOK_PREVIEW__.storyStoreValue
			await store.cacheAllCSFFiles()
			const out = {}
			for (const [id, story] of Object.entries(store.extract())) {
				const fluid = story.parameters?.fluid
				if (fluid?.case)
					out[id] = fluid.mode ? `${fluid.case}/${fluid.mode}` : fluid.case
			}
			return out
		})
	} catch {
		return {}
	} finally {
		await page.close()
	}
}

/**
 * @param {import('@playwright/test').Browser} browser
 * @param {string} before base URL
 * @param {string} after base URL
 */
export async function storybookPages(browser, before, after) {
	const [a, b] = await Promise.all([stories(before), stories(after)])
	const [ca, cb] = await Promise.all([
		caseKeys(browser, before, a[0].id),
		caseKeys(browser, after, b[0].id),
	])
	const bIds = new Map(b.map((s) => [s.id, s]))
	const pages = []
	const leftA = []
	for (const s of a) {
		if (bIds.has(s.id)) {
			pages.push(page(before, after, s, bIds.get(s.id), 'id'))
			bIds.delete(s.id)
		} else leftA.push(s)
	}
	const group = (list, cases) => {
		const m = new Map()
		for (const s of list) {
			const key = cases[s.id]
			if (!key) continue
			if (!m.has(key)) m.set(key, [])
			m.get(key).push(s)
		}
		return m
	}
	const ga = group(leftA, ca)
	const gb = group([...bIds.values()], cb)
	const pairedA = new Set()
	for (const [key, list] of ga) {
		const other = gb.get(key)
		if (list.length === 1 && other?.length === 1) {
			pages.push(page(before, after, list[0], other[0], `case ${key}`))
			pairedA.add(list[0].id)
			bIds.delete(other[0].id)
		}
	}
	return {
		pages,
		unmatched: {
			before: leftA.filter((s) => !pairedA.has(s.id)).map((s) => s.id),
			after: [...bIds.keys()],
		},
	}
}

const page = (before, after, a, b, by) => ({
	key: a.id === b.id ? a.id : `${a.id} ⇄ ${b.id}`,
	label: a.id === b.id ? a.id : `${a.id} ⇄ ${b.id}`,
	title: b.title,
	by,
	before: `${before}/iframe.html?id=${a.id}&viewMode=story`,
	after: `${after}/iframe.html?id=${b.id}&viewMode=story`,
})

/** Storybook's preview is ready when the story rendered (or errored). */
export async function storybookReady(page) {
	await page
		.waitForFunction(
			() =>
				document.querySelector('#storybook-root > *, #storybook-docs > *') ||
				document.body.classList.contains('sb-show-errordisplay'),
			null,
			{ timeout: 15_000 },
		)
		.catch(() => {})
	const errored = await page.evaluate(() =>
		document.body.classList.contains('sb-show-errordisplay'),
	)
	if (errored) {
		const text = await page.evaluate(
			() =>
				document.querySelector('#error-message')?.textContent ??
				'story errored',
		)
		throw new Error(`Storybook error display: ${text.slice(0, 200)}`)
	}
}
