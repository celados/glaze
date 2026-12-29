import { attachFluidGroup } from '@celados/glaze/motion/group'
import { checkboxStyle } from '@celados/glaze/stylex/checkbox'
import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import {
	Checkbox,
	CheckboxGroup,
	CheckboxIndicator,
} from '@ui-sdk/solid/checkbox'
import { createEffect, createSignal, For, onSettled } from 'solid-js'

import {
	Checkbox as GlazeCheckbox,
	CheckboxGroup as GlazeCheckboxGroup,
	CheckboxItem as GlazeCheckboxItem,
} from '../../src/components/checkbox'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": checkboxes built the way an app builds its own,
// from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/checkbox`), the look (`stylex/checkbox`) and the
// group's travelling layers (`motion/group`), imported through the package
// subpaths. The tick's draw and erase are CSS on UI SDK's presence
// attributes. The pre-bound `Checkbox` and `CheckboxGroup` sit beside them;
// tests/storybook/checkbox.spec.ts checks that both behave alike (roles,
// names, checked state, the row press, the group's value and arrow keys).

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		width: 280,
	},
})

const rows = [
	{ value: 'mentions', label: 'Mentions' },
	{ value: 'replies', label: 'Replies' },
	{ value: 'digest', label: 'Digest' },
] as const

/** The square's marks: the tick and the dash, in UI SDK's indicator. */
function Marks() {
	const c = checkboxStyle()
	return (
		<CheckboxIndicator {...c.indicator()}>
			<svg
				data-mark="check"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				{...c.mark()}
			>
				<path d="M6 12L10 16L18 8" pathLength="1" {...c.checkPath()} />
			</svg>
			<svg
				data-mark="indeterminate"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				{...c.mark()}
			>
				<path d="M7 12H17" pathLength="1" {...c.dashPath()} />
			</svg>
		</CheckboxIndicator>
	)
}

function ComposedCheckbox(props: { label: string }) {
	const c = checkboxStyle()
	return (
		<label {...c.row()}>
			<Checkbox {...c.square()}>
				<Marks />
			</Checkbox>
			<span {...c.label()}>
				<span aria-hidden="true" {...c.labelReserve()}>
					{props.label}
				</span>
				<span {...c.labelText()}>{props.label}</span>
			</span>
		</label>
	)
}

function ComposedGroup(props: { name: string }) {
	const c = checkboxStyle()
	const [value, setValue] = createSignal<string[]>(['mentions'])
	const [active, setActive] = createSignal<number | null>(null)
	const indices = () =>
		rows.flatMap((row, index) => (value().includes(row.value) ? [index] : []))
	let element: HTMLDivElement | undefined
	let group: ReturnType<typeof attachFluidGroup> | undefined
	onSettled(() => {
		if (!element) return
		group = attachFluidGroup(element, {
			selection: 'multiple',
			keyboard: 'focus',
			highlight: c.groupHighlight(),
			selected: c.groupSelected(),
			ring: c.groupRing(),
			onActiveChange: setActive,
		})
		group.setSelection({ mode: 'multiple', indices: indices() })
		return () => {
			group?.()
			group = undefined
		}
	})
	createEffect(indices, (next) => {
		group?.setSelection({ mode: 'multiple', indices: next })
	})
	return (
		<CheckboxGroup
			ref={(el: HTMLDivElement) => (element = el)}
			aria-label={props.name}
			value={value()}
			onValueChange={(next) => setValue(next)}
			{...c.group()}
		>
			<For each={rows}>
				{(row, index) => {
					const r = () => checkboxStyle({ active: active() === index() })
					return (
						<label data-fluid-hover-index={index()} {...r().groupRow()}>
							<Checkbox value={row.value} {...r().groupSquare()}>
								<Marks />
							</Checkbox>
							<span {...r().groupLabel()}>
								<span aria-hidden="true" {...r().labelReserve()}>
									{row.label}
								</span>
								<span {...r().labelText()}>{row.label}</span>
							</span>
						</label>
					)
				}}
			</For>
		</CheckboxGroup>
	)
}

function PreBoundGroup(props: { name: string }) {
	return (
		<GlazeCheckboxGroup aria-label={props.name} defaultValue={['mentions']}>
			<For each={rows}>
				{(row, index) => (
					<GlazeCheckboxItem
						index={index()}
						value={row.value}
						label={row.label}
					/>
				)}
			</For>
		</GlazeCheckboxGroup>
	)
}

export function CheckboxComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<div data-key="composed" {...toSolid(stylex.props(s.column))}>
				<ComposedCheckbox label="Composed" />
				<ComposedGroup name="Composed alerts" />
			</div>
			<div data-key="pre-bound" {...toSolid(stylex.props(s.column))}>
				<GlazeCheckbox label="Pre-bound" />
				<PreBoundGroup name="Pre-bound alerts" />
			</div>
		</div>
	)
}
