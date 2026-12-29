import type { StartMiddleware } from '@solidjs/vite-plugin'

import { createAPIHandler } from 'filesystem-routing/api'
import routes from 'virtual:file-routes'

import { markdownTwin } from '../gateway/src/negotiate'
import { ffRedirects } from './content/coverage'
import { pageBySlug, pages } from './content/pages'
import { pageMarkdown } from './lib/markdown'

const api = createAPIHandler(routes)

const markdown = (body: string) =>
	new Response(body, {
		headers: { 'content-type': 'text/markdown; charset=utf-8', vary: 'Accept' },
	})

/** `/llms.txt`: the index of every page's Markdown twin. */
function llms(origin: string) {
	const lines = pages.map(
		(page) =>
			`- [${page.title}](${origin}${page.href}.md): ${page.description}`,
	)
	return `# Glaze\n\n> Styled Solid 2 components on UI SDK, built on Fluid Functionalism's design. Every page below is Markdown.\n\n${lines.join('\n')}\n`
}

/**
 * Storybook moved from the root of ui.celados.com to /storybook/ (docs/site.md):
 * its old deep links (`/?path=/story/…`, `/iframe.html?id=…`, `/index.json`)
 * keep working, query included.
 */
function storybookRedirect(url: URL): string | undefined {
	// `/Storybook`, `/storybook` and any other casing: Storybook's own root.
	const typed = /^\/storybook(\/.*)?$/i.exec(url.pathname)
	if (typed && !url.pathname.startsWith('/storybook/'))
		return `${url.origin}/storybook${typed[1] ?? '/'}${url.search}`
	const moved =
		(url.pathname === '/' && url.searchParams.has('path')) ||
		url.pathname === '/iframe.html' ||
		url.pathname === '/index.json'
	if (!moved) return undefined
	return `${url.origin}/storybook${url.pathname}${url.search}`
}

/** FF's URLs for pages ours covers under another slug or as a section (content/coverage.ts). */
const ff = ffRedirects(pages)

/**
 * `/docs/<ff-slug>` (and its `.md`) of a Fluid Functionalism page this site
 * covers under another slug or as a section: our page, or its twin without
 * the anchor. A slug that is one of our pages is never redirected.
 */
function ffRedirect(url: URL): string | undefined {
	const match = /^\/docs\/([a-z0-9-]+)(\.md)?$/.exec(url.pathname)
	const to = match && !pageBySlug.has(match[1]!) ? ff.get(match[1]!) : undefined
	if (!to) return undefined
	return `${url.origin}${match![2] ? `${to.replace(/#.*/, '')}.md` : to}`
}

/**
 * Before the pages: old Storybook links, FF's URLs, `/llms.txt`, each doc page's Markdown twin (`/docs/<slug>.md`,
 * `/docs.md` for the introduction, or the page's own URL with `Accept: text/markdown`), then route
 * files' HTTP handlers.
 */
const middleware: StartMiddleware = async (event, next) => {
	const url = new URL(event.request.url)
	const storybook = storybookRedirect(url)
	if (storybook) return Response.redirect(storybook, 301)
	const fromFf = ffRedirect(url)
	if (fromFf) return Response.redirect(fromFf, 301)
	if (url.pathname === '/llms.txt') return markdown(llms(url.origin))
	// The twin by its own URL, or the page's URL asked for Markdown.
	const twin = markdownTwin(url, event.request.headers.get('accept'))
	if (twin !== undefined) {
		const entry = pageBySlug.get(twin || 'introduction')
		if (entry)
			return markdown(await pageMarkdown(entry, (await entry.load()).default))
	}
	return api(event.request, () => next())
}

export default middleware
