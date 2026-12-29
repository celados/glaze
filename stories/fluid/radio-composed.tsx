import { attachFluidGroup } from '@celados/glaze/motion/group'
import { toSolid } from '@celados/glaze/stylex/compose'
import { radioStyle } from '@celados/glaze/stylex/radio'
import * as stylex from '@stylexjs/stylex'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/solid/radio'
import { createSignal, For, onSettled } from 'solid-js'

import {
	Radio as GlazeRadio,
	RadioGroup as GlazeRadioGroup,
} from '../../src/components/radio'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a radio group built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/radio`), the look (`stylex/radio`) and the
// group's layers (`motion/group`), through the package subpaths. The
// pre-bound `RadioGroup` sits beside it; tests/storybook/radio.spec.ts checks
// that both behave alike.

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		width: 280,
	},
})

const rows = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' },
] as const

function ComposedGroup() {
	const r = radioStyle()
	const [active, setActive] = createSignal<number | null>(null)
	const [value, setValue] = createSignal<string | null>(null)
	let element: HTMLDivElement | undefined
	let group: ReturnType<typeof attachFluidGroup> | undefined
	onSettled(() => {
		if (!element) return
		group = attachFluidGroup(element, {
			selection: 'single',
			keyboard: false,
			highlight: r.groupHighlight(),
			selected: r.groupSelected(),
			ring: r.groupRing(),
			onActiveChange: setActive,
		})
		return () => {
			group?.()
			group = undefined
		}
	})
	return (
		<RadioGroup
			aria-label="Composed range"
			ref={(el: HTMLDivElement) => (element = el)}
			value={value()}
			onValueChange={(next) => {
				setValue(next)
				group?.setSelection({
					mode: 'single',
					index: rows.findIndex((row) => row.value === next),
				})
			}}
			{...r.group()}
		>
			<For each={rows}>
				{(row, index) => {
					const p = () => radioStyle({ active: active() === index() })
					return (
						<label data-fluid-hover-index={index()} {...p().row()}>
							<Radio value={row.value} {...p().radio()}>
								<RadioIndicator {...p().indicator()} />
							</Radio>
							<span {...p().label()}>
								<span aria-hidden="true" {...p().labelReserve()}>
									{row.label}
								</span>
								<span {...p().labelText()}>{row.label}</span>
							</span>
						</label>
					)
				}}
			</For>
		</RadioGroup>
	)
}

export function RadioComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<ComposedGroup />
			<GlazeRadioGroup aria-label="Pre-bound range">
				<For each={rows}>
					{(row, index) => (
						<GlazeRadio index={index()} value={row.value} label={row.label} />
					)}
				</For>
			</GlazeRadioGroup>
		</div>
	)
}
