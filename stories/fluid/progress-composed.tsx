import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { progressStyle } from '@celados/glaze/stylex/progress'
import * as stylex from '@stylexjs/stylex'
import {
	Progress,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
} from '@ui-sdk/solid/progress'
import { createSignal } from 'solid-js'

import { Bar, Ring } from './progress-cases'

// "Composed from the layers": a bar and a ring built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/progress`) and the look (`stylex/progress`),
// imported through the package subpaths. The fill's slide and the ring's arc
// are CSS on UI SDK's `--progress-value` and the value given to the arc, so
// no motion module is needed. The pre-bound `Progress` sits beside them;
// tests/storybook/progress.spec.ts checks that both behave alike (the
// progressbar's name and value, the shown value, the fill's share).

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24, width: 320 },
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
})

function ComposedBar(props: { value: number; label: string }) {
	const p = progressStyle()
	return (
		<Progress {...p.root()} value={props.value}>
			<div {...toSolid(stylex.props(s.row))}>
				<ProgressLabel {...p.label()}>{props.label}</ProgressLabel>
				<ProgressValue {...p.value()} />
			</div>
			<ProgressTrack {...p.track()}>
				<ProgressIndicator {...p.indicator()} />
			</ProgressTrack>
		</Progress>
	)
}

function ComposedRing(props: { value: number; label: string }) {
	const p = () => progressStyle({ inline: true, percent: props.value })
	return (
		<Progress {...p().root()} value={props.value}>
			<ProgressTrack {...p().circle()}>
				<svg aria-hidden="true" {...p().circleSvg()}>
					<circle {...p().circleTrack()} />
					<ProgressIndicator
						render={(part) => <circle {...part} pathLength={100} />}
						{...p().circleArc()}
					/>
				</svg>
			</ProgressTrack>
			<ProgressLabel {...p().label()}>{props.label}</ProgressLabel>
			<ProgressValue {...p().value()} />
		</Progress>
	)
}

export function ProgressComposed() {
	const [value, setValue] = createSignal(40)
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<ComposedBar value={value()} label="Composed upload" />
			<Bar value={value()} label="Pre-bound upload" />
			<ComposedRing value={value()} label="Composed sync" />
			<Ring value={value()} label="Pre-bound sync" />
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setValue((v) => (v === 40 ? 80 : 40))}
			>
				Advance
			</button>
		</div>
	)
}
