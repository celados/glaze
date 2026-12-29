import { generateHydrationScript, renderToString } from '@solidjs/web'

import { App } from './app'

export function render() {
	const body = renderToString(() => <App />)
	return `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,">${generateHydrationScript()}</head><body><div id="app">${body}</div><script type="module" src="/tests/ssr/hydration/entry-client.tsx"></script></body></html>`
}
