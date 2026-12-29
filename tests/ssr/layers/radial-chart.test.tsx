import type {
	RadialChartState,
	RadialShellProps,
} from '@celados/glaze/charts/radial'
import type * as RadialComponent from '@celados/glaze/radial-chart'

import { renderToString } from '@solidjs/web'
import { expect, expectTypeOf, test } from 'vitest'

import { RadialChart } from '../../../src/components/radial-chart'

test('radial exposes overlay composition through the shell entry', () => {
	expectTypeOf<RadialComponent.RadialChartProps>().not.toHaveProperty('overlay')
	expectTypeOf<RadialShellProps>().toHaveProperty('overlay')
	expectTypeOf<RadialChartState['hoveredIndex']>().toEqualTypeOf<
		() => number | null
	>()
	// @ts-expect-error The styled component entry does not export the overlay state.
	expectTypeOf<RadialComponent.RadialChartState>().toBeAny()
})

test('radial SSR paints the controlled selection before the motion host mounts', () => {
	const html = renderToString(() => (
		<RadialChart
			id="server-radial"
			ariaLabel="Server radial values"
			data={[
				{ time: 'Alpha', value: 20 },
				{ time: 'Beta', value: 40 },
				{ time: 'Gamma', value: 60 },
				{ time: 'Delta', value: 80 },
			]}
			series={[{ dataKey: 'value' }]}
			layers={[
				{ kind: 'bar', props: {} },
				{ kind: 'scrubber', props: {} },
			]}
			center={{ dataKey: 'value' }}
			hoveredIndex={1}
			nowIndex={3}
		/>
	))
	expect(html).toContain('aria-label="Server radial values"')
	expect(html).toContain('transform="rotate(135)"')
	expect(html).not.toContain('transform="rotate(360)"')
	expect(html).toContain('Beta')
})
