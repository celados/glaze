import { handleRequest } from 'virtual:solid-ssr-handler'

/**
 * The front door: everything goes to Solid (middleware.ts, then the
 * pages).
 */
export default {
	fetch(request: Request) {
		return handleRequest(request)
	},
}
