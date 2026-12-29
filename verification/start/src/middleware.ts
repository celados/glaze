import type { StartMiddleware } from '@solidjs/vite-plugin'

import { createAPIHandler } from 'filesystem-routing/api'
import routes from 'virtual:file-routes'

// An app composes its request pipeline here (CSP, maintenance, the API routes);
// the API handler is the one part every app runs.
const api = createAPIHandler(routes)

const middleware: StartMiddleware = (event, next) =>
	api(event.request, () => next())

export default middleware
