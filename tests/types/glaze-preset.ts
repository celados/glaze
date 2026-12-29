// `glaze()` returns Glaze's own copy of the harness `Contribution` shape (the
// published declarations import nothing): it must stay assignable to the real
// one, so `harness(..., glaze({ files }))` type-checks in a consumer.
import type { Contribution } from '@celados/harness'

import { glaze } from '../../src/lint/stylex-interaction.js'

export const contribution: Contribution = glaze({
	files: ['apps/web/**'],
	exclude: ['apps/web/legacy/**'],
})
