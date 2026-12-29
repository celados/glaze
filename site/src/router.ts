import { createRouter } from '@solidjs/router'
import { fileRoutes } from '@solidjs/router/fs'
import { pageRoutes } from 'virtual:file-routes'

// Only site navigation opts in. In-page demo links retain their own semantics.
export const Router = createRouter({
	routes: fileRoutes(pageRoutes),
	explicitLinks: true,
})
