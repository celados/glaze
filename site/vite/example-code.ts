import type { Plugin } from 'vite-plus'

import { codeToHtml } from '@pierre/highlights'
import pierreDark from '@pierre/highlights/themes/pierre-dark'
import pierreLight from '@pierre/highlights/themes/pierre-light'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const QUERY = '?code'
/** Where the highlighted fragments are served from (the client build's static assets). */
const DIR = 'assets/code'

/**
 * A source file's highlighted HTML. Both Pierre themes are written as
 * light-dark() colors; the code block owns the tint, so the theme's own
 * background is dropped.
 */
function highlight(source: string, file: string) {
	const lang = file.endsWith('.css')
		? 'css'
		: file.endsWith('.md')
			? 'markdown'
			: /\.tsx?$/.test(file)
				? 'tsx'
				: 'text'
	return new TextDecoder()
		.decode(
			codeToHtml(source, {
				lang,
				themes: { light: pierreLight, dark: pierreDark },
				defaultColor: 'light-dark()',
			}),
		)
		.replace(/^(<pre[^>]*style="[^"]*?)background-color:[^;"]*;?/, '$1')
}

/**
 * `import code from './examples/basic.tsx?code'`: the module's source and the
 * URL of its highlighted HTML (`Code`), made at build time with Pierre's
 * highlighter (the makers of @pierre/words, Glaze's Markdown renderer); no
 * highlighter ships to the browser. The HTML is a static asset,
 * `assets/code/<content hash>.html`, served at its URL without the extension
 * (Workers static assets redirect `x.html` to `x`), fetched when the Code tab or a source
 * row first opens: neither the page's HTML, its JS nor the Worker carries it
 * (docs/site.md#code-tab). `source` stays inline for Copy and the Markdown twins.
 * Both Pierre themes are written as light-dark() colors, so the code follows
 * the page's color-scheme, `system` included.
 */
export function exampleCode(): Plugin {
	// Dev: the fragments the dev server answers, by path.
	const served = new Map<string, string>()
	let serve = false
	return {
		name: 'glaze-site:example-code',
		enforce: 'pre',
		configResolved(config) {
			serve = config.command === 'serve'
		},
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const html = served.get(req.url?.split('?')[0] ?? '')
				if (html === undefined) return next()
				res.setHeader('content-type', 'text/html; charset=utf-8')
				res.end(html)
			})
		},
		async resolveId(id, importer) {
			if (!id.endsWith(QUERY)) return null
			const resolved = await this.resolve(
				id.slice(0, -QUERY.length),
				importer,
				{ skipSelf: true },
			)
			return resolved && `\0${resolved.id}${QUERY}`
		},
		async load(id) {
			if (!id.startsWith('\0') || !id.endsWith(QUERY)) return null
			const file = id.slice(1, -QUERY.length)
			this.addWatchFile(file)
			const source = (await readFile(file, 'utf8')).trim()
			const html = highlight(source, file)
			const hash = createHash('sha256').update(html).digest('hex').slice(0, 16)
			const href = `/${DIR}/${hash}`
			const fileName = `${DIR}/${hash}.html`
			if (serve) served.set(href, html)
			// Only the browser fetches it: the client build serves it, the server
			// build needs just its URL.
			else if (this.environment.name === 'client')
				this.emitFile({ type: 'asset', fileName, source: html })
			return `export default ${JSON.stringify({ source, href })}`
		},
	}
}
