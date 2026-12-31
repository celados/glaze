import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Match, omit, Show, Switch } from 'solid-js'

import {
	Progress,
	ProgressCircle,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
	type ProgressProps,
} from '../../src/components/progress'
import { button } from '../../src/stylex/button'
import { progressValues } from '../../verification/fluid/fixture-data-display'
import { Readout } from './input-story'

// Progress states on UI SDK's Progress with Glaze's look
// (docs/ui-sdk-migration/components/progress.md). The bar is CarouselDots'
// progress pill, the ring the Button's loading glyph.

const layout = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24, width: 320 },
	row: { display: 'flex', alignItems: 'center', gap: 24 },
	between: { justifyContent: 'space-between' },
	buttons: { display: 'flex', gap: 8 },
	tall: { height: 200 },
})

type Value = number | null

/** A bar: the label and value in a row above the capsule. */
export function Bar(props: { value: Value; label: string } & ProgressProps) {
	return (
		<Progress {...omit(props, 'label')}>
			<div {...stylex.props(layout.row, layout.between)}>
				<ProgressLabel>{props.label}</ProgressLabel>
				<ProgressValue />
			</div>
			<ProgressTrack>
				<ProgressIndicator />
			</ProgressTrack>
		</Progress>
	)
}

/** The standing capsule between its label and value. */
export function Column(props: { value: Value; label: string }) {
	return (
		<Progress value={props.value} orientation="vertical" styles={layout.tall}>
			<ProgressLabel>{props.label}</ProgressLabel>
			<ProgressTrack>
				<ProgressIndicator />
			</ProgressTrack>
			<ProgressValue />
		</Progress>
	)
}

/** A ring with its label and value beside it. */
export function Ring(props: {
	value: Value
	label: string
	'data-testid'?: string
}) {
	return (
		<Progress value={props.value} inline data-testid={props['data-testid']}>
			<ProgressCircle />
			<ProgressLabel>{props.label}</ProgressLabel>
			<ProgressValue />
		</Progress>
	)
}

export function ProgressColumn(props: { children: JSX.Element }) {
	return <div {...stylex.props(layout.column)}>{props.children}</div>
}

export function ProgressValues(props: { ring?: boolean }) {
	return (
		<ProgressColumn>
			<For each={progressValues}>
				{(value) =>
					props.ring ? (
						<Ring value={value} label={`${value}%`} />
					) : (
						<Bar value={value} label={`${value}%`} />
					)
				}
			</For>
		</ProgressColumn>
	)
}

/** Back, Advance and Finish move the bar and the ring together. */
export function ProgressStepper() {
	const [value, setValue] = createSignal(20)
	return (
		<ProgressColumn>
			<Bar value={value()} label="Syncing" data-testid="syncing-bar" />
			<Ring value={value()} label="Syncing" data-testid="syncing-ring" />
			<div {...stylex.props(layout.buttons)}>
				<button
					type="button"
					onClick={() => setValue((v) => Math.max(0, v - 20))}
					{...button({ variant: 'secondary' })}
				>
					Back
				</button>
				<button
					type="button"
					onClick={() => setValue((v) => Math.min(100, v + 20))}
					{...button({ variant: 'secondary' })}
				>
					Advance
				</button>
				<button
					type="button"
					onClick={() => setValue(100)}
					{...button({ variant: 'ghost' })}
				>
					Finish
				</button>
			</div>
		</ProgressColumn>
	)
}

/**
 * The value held by the app, set from outside the progress (what the old
 * `Progress.RootProvider` story showed): a vertical bar at 20, Set 80 moves
 * it.
 */
export function ProgressOutsideValue() {
	const [value, setValue] = createSignal(20)
	return (
		<>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setValue(80)}
			>
				Set 80
			</button>
			<Progress value={value()} orientation="vertical">
				<ProgressLabel>Upload</ProgressLabel>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
				<ProgressValue />
			</Progress>
			<Readout name="progress">{value()}</Readout>
		</>
	)
}

/**
 * Indeterminate, then a value: the sweep stops and the fill and the arc land on
 * the value at once; Advance then springs them to 90. Resolve sits before the
 * progress, Unknown and Advance after it.
 */
export function ProgressResolve() {
	const [value, setValue] = createSignal<Value>(null)
	return (
		<ProgressColumn>
			<div {...stylex.props(layout.buttons)}>
				<button
					type="button"
					onClick={() => setValue(60)}
					{...button({ variant: 'secondary' })}
				>
					Resolve
				</button>
			</div>
			<Bar value={value()} label="Preparing" />
			<Ring value={value()} label="Preparing" />
			{/* Shows no value, and opts out: neither announces its changes. */}
			<Progress value={value()} aria-label="Quiet">
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<Progress value={value()}>
				<ProgressLabel>Silenced</ProgressLabel>
				<ProgressValue aria-live="off" />
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<div {...stylex.props(layout.buttons)}>
				<button
					type="button"
					onClick={() => setValue(null)}
					{...button({ variant: 'secondary' })}
				>
					Unknown
				</button>
				<button
					type="button"
					onClick={() => setValue(90)}
					{...button({ variant: 'secondary' })}
				>
					Advance
				</button>
			</div>
		</ProgressColumn>
	)
}

/** Right to left: the bar fills from the right and the sweep runs leftward. */
export function ProgressRtl() {
	return (
		<div dir="rtl">
			<ProgressColumn>
				<Bar value={40} label="جارٍ الرفع" />
				<Bar value={null} label="جارٍ التحضير" />
				<Ring value={40} label="جارٍ الرفع" />
			</ProgressColumn>
		</div>
	)
}

/**
 * UI SDK's range and format options: `min` / `max`, a unit format, a function
 * format, and `getValueLabel` for screen readers.
 */
export function ProgressFormats() {
	return (
		<ProgressColumn>
			<Bar value={3} min={1} max={5} label="Account setup, step 3 of 5" />
			<Bar
				value={120}
				max={250}
				format={{ style: 'unit', unit: 'gigabyte' }}
				label="Download"
			/>
			<Bar
				value={45}
				max={60}
				format={(minutes: number) => `${60 - minutes} min left`}
				label="Backup"
			/>
			<Bar
				value={3}
				max={12}
				getValueLabel={(value, details) =>
					`${value} of ${details.max} files, ${details.formatted}`
				}
				label="Copying files"
			/>
		</ProgressColumn>
	)
}

/**
 * Native attributes, a class and style function and `render` on the root; a
 * `color` accent on a second bar.
 */
export function ProgressNativeProps() {
	return (
		<ProgressColumn>
			<Progress
				value={40}
				id="native-progress"
				data-testid="native-progress"
				aria-label="Native upload"
				title="Upload"
				class={(state) => `app-progress app-${state.status}`}
				style={{ 'margin-inline': '4px' }}
				render={(part) => <section {...part} />}
			>
				<ProgressTrack data-testid="native-track">
					<ProgressIndicator data-testid="native-indicator" />
				</ProgressTrack>
			</Progress>
			<Progress value={40} color="danger" aria-label="Danger upload">
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
		</ProgressColumn>
	)
}

export function ProgressConditional() {
	const [uploading, setUploading] = createSignal(true)
	return (
		<ProgressColumn>
			<div {...stylex.props(layout.buttons)}>
				<button
					type="button"
					onClick={() => setUploading((active) => !active)}
					{...button({ variant: 'secondary' })}
				>
					{uploading() ? 'Pause' : 'Resume'}
				</button>
			</div>
			<Show when={uploading()}>
				<Bar label="Uploading" value={0.5} max={1} />
			</Show>
			<Switch>
				<Match when={!uploading()}>
					<Progress value={0.5} max={1} inline>
						<ProgressCircle />
						<ProgressLabel>Paused</ProgressLabel>
						<ProgressValue />
					</Progress>
				</Match>
			</Switch>
		</ProgressColumn>
	)
}
