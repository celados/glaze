import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { RadialChart } from '@celados/glaze/radial-chart'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, Show, onSettled } from 'solid-js'

import {
	radialControlledSelection,
	radialFixtures,
} from '../../verification/charts/oracle/fixtures/radial'
import { installRadialOracle } from '../../verification/charts/oracle/fixtures/radial-contract'

import '../../verification/charts/oracle/frame.css'
import './radial.css'
export default {
	title: 'Oracle/Radial',
	parameters: { layout: 'fullscreen' },
} satisfies Meta
function fixture(
	name: keyof typeof radialFixtures,
	controlled = false,
): StoryObj {
	return {
		render: () => {
			onSettled(() => {
				return installRadialOracle(document)
			})
			const [replay, setReplay] = createSignal({ epoch: 0 })
			const [changed, setChanged] = createSignal(false)
			return (
				<>
					<div class="oracle-box radial-oracle" data-freeze="a">
						<Show when={replay()} keyed>
							{(_replay) => (
								<RadialChart
									{...radialFixtures[name]}
									hoveredIndex={
										controlled
											? changed()
												? radialControlledSelection.next
												: radialControlledSelection.initial
											: undefined
									}
								/>
							)}
						</Show>
					</div>
					<div class="oracle-controls">
						{controlled && (
							<button
								{...button()}
								id="oracle-update"
								onClick={() => setChanged((value) => !value)}
							>
								Change selected bin
							</button>
						)}
						<button
							{...button()}
							id="oracle-replay"
							onClick={() => setReplay((v) => ({ epoch: v.epoch + 1 }))}
						>
							Replay
						</button>
					</div>
				</>
			)
		},
	}
}
export const Overview = fixture('overview')
export const TodayVsYesterday = fixture('today-vs-yesterday')
export const TimeAxis = fixture('time-axis')
export const Categories = fixture('categories')
export const AngularRings = fixture('angular-rings')
export const PatternedDots = fixture('patterned-dots')
export const Controlled = fixture('today-vs-yesterday', true)
