import type { PlaywrightTestConfig } from '@playwright/test'

import { resolve } from 'node:path'

const ci = Boolean(process.env.CI)
const root = resolve(import.meta.dirname, '..')

/**
 * CI policy shared by every Playwright config (docs/storybook.md#flaky-tests):
 * one retry, so a test that fails and then passes is reported as flaky instead
 * of failing the run, and a JSON report per suite in `test-reports/` that
 * `scripts/e2e-summary.mjs` turns into the job summary (flaky tests listed). A
 * suite split with `--shard` summarizes each shard in its own job: no artifact
 * carries reports between jobs. Local runs use the failures reporter (failures and retries as they
 * occur, then a summary, no progress lines: 1.65) and no
 * retries.
 */
export function ciPolicy(
	suite: string,
): Pick<PlaywrightTestConfig, 'retries' | 'reporter'> {
	if (!ci) return { retries: 0, reporter: 'failures' }
	return {
		retries: 1,
		reporter: [
			['list'],
			['json', { outputFile: resolve(root, 'test-reports', `${suite}.json`) }],
		],
	}
}
