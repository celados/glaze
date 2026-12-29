import { renderToString } from '@solidjs/web'
import { expect, test } from 'vitest'

import { LineChart } from '../../../src/components/line-chart'
import {
	guideOptions,
	guideRows,
} from '../../../verification/charts/oracle/fixtures/guides'

test('time-series guide patterns and masks are present in the server SVG', () => {
	const html = renderToString(() => (
		<LineChart
			{...guideOptions}
			data={guideRows}
			lines={[{ dataKey: 'value' }]}
			animationDuration={0}
		/>
	))
	expect(html).toContain('gc-guide-band')
	expect(html).toContain('gc-guide-deadline')
	expect(html).toContain('<pattern')
	expect(html).toContain('<mask')
	expect(html).toContain('Chart ranges')
	expect(html).toContain('14 – 35')
})
