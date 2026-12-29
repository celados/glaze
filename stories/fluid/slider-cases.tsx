import * as stylex from '@stylexjs/stylex'
import { Field, FieldLabel } from '@ui-sdk/solid/field'
import { createSignal, createUniqueId, For } from 'solid-js'

import { Checkbox } from '../../src/components/checkbox'
import { createSliderController, Slider } from '../../src/components/slider'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { input } from '../../src/stylex/input'
import { Readout } from './input-story'

// Glaze-only states of Slider on UI SDK (docs/ui-sdk-migration/components/slider.md):
// each is one of UI SDK's documented Slider behaviors with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: 288 },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
	tall: { display: 'flex', gap: 32, height: 180 },
	wrap: { flexWrap: 'wrap' },
	labField: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		fontSize: size.caption,
		color: colors.mutedForeground,
	},
	rail: {
		backgroundImage:
			'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
		borderColor: 'transparent',
	},
})

const submit =
	(set: (text: string) => void) =>
	(event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
		event.preventDefault()
		const entries = [...new FormData(event.currentTarget)].map(
			([name, value]) => `${name}=${String(value)}`,
		)
		set(entries.join('&') || 'nothing')
	}

/** `orientation="vertical"`: the bottom is the minimum, ArrowUp increases. */
export function SliderVertical() {
	return (
		<div {...stylex.props(s.tall)}>
			<Slider orientation="vertical" defaultValue={50} label="Bass" />
			<Slider
				orientation="vertical"
				defaultValue={[20, 70]}
				label="Band"
				showSteps
				step={10}
			/>
		</div>
	)
}

/** Right to left: the minimum is on the right, ArrowLeft increases. */
export function SliderRtl() {
	return (
		<div dir="rtl" {...stylex.props(s.column)}>
			<Slider defaultValue={30} label="الصوت" />
			<Slider defaultValue={[20, 60]} label="السعر" />
			<Slider defaultValue={40} label="السطوع" variant="scrubber" />
		</div>
	)
}

/**
 * `readOnly` (FF's default-density row): focusable and submitted, while keys,
 * presses and drags leave the value alone; the readout counts changes.
 */
export function SliderReadOnly() {
	const [changes, setChanges] = createSignal(0)
	return (
		<>
			<Slider
				defaultValue={40}
				readOnly
				name="volume"
				label="Volume"
				onValueChange={() => setChanges((n) => n + 1)}
			/>
			<Readout name="slider-changes">{changes()}</Readout>
		</>
	)
}

/**
 * A native form: a range submits `start/end`, a single value its number, a
 * slider outside joins through `form`, and Reset returns each to its
 * `defaultValue` (reason `reset`).
 */
export function SliderForm() {
	const id = createUniqueId()
	const [submitted, setSubmitted] = createSignal('none')
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<form id={id} {...stylex.props(s.column)} onSubmit={submit(setSubmitted)}>
				<Slider
					name="price"
					defaultValue={[200, 800]}
					max={1000}
					step={10}
					label="Price"
					onValueChange={(_, details) => setReason(details.reason)}
				/>
				<Slider
					name="rating"
					defaultValue={3}
					min={1}
					max={5}
					label="Minimum rating"
					required
				/>
				<Slider defaultValue={10} label="Unnamed" />
				<Slider name="locked" defaultValue={7} label="Locked" disabled />
			</form>
			<Slider
				name="distance"
				form={id}
				defaultValue={25}
				step={5}
				label="Distance"
			/>
			<div {...stylex.props(s.row)}>
				<button type="submit" form={id} {...button({ variant: 'primary' })}>
					Save
				</button>
				<button type="reset" form={id} {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/**
 * Sliders in a `<fieldset>` that "Disable" disables: they look and act disabled
 * and leave the form's data, as UI SDK documents.
 */
export function SliderFieldset() {
	const [disabled, setDisabled] = createSignal(true)
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<form {...stylex.props(s.column)} onSubmit={submit(setSubmitted)}>
			<fieldset disabled={disabled()} {...stylex.props(s.column)}>
				<legend>Audio</legend>
				<Slider name="gain" defaultValue={30} label="Gain" />
				<Slider name="mix" defaultValue={[10, 90]} label="Mix" />
			</fieldset>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setDisabled((value) => !value)}
				>
					{disabled() ? 'Enable' : 'Disable'}
				</button>
				<button type="submit" {...button({ variant: 'primary' })}>
					Save
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</form>
	)
}

/**
 * `controller` from `createSliderController()`: buttons outside set and focus
 * the slider; changes come with the `imperative` reason.
 */
export function SliderController() {
	const volume = createSliderController<number>()
	const [value, setValue] = createSignal(40)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => volume.setValue(0)}
				>
					Mute
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => volume.setValue(volume.getValue() + 10)}
				>
					Louder
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => volume.focus()}
				>
					Focus
				</button>
			</div>
			<Slider
				defaultValue={40}
				controller={volume}
				label="Volume"
				onValueChange={(next, details) => {
					setValue(next)
					setReason(details.reason)
				}}
			/>
			<Readout name="value">{value()}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/**
 * `onValueCommit` runs once per interaction (a release, a key coming up),
 * `onValueChange` on every step; a press that changes nothing commits nothing.
 */
export function SliderCommit() {
	const [changes, setChanges] = createSignal(0)
	const [commits, setCommits] = createSignal<string[]>([])
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				defaultValue={50}
				label="Brightness"
				onValueChange={() => setChanges((n) => n + 1)}
				onValueCommit={(value, details) =>
					setCommits((list) => [...list, `${value} ${details.reason}`])
				}
			/>
			<Readout name="changes">{changes()}</Readout>
			<Readout name="commits">{commits().join(', ') || 'none'}</Readout>
		</div>
	)
}

/**
 * A price range whose thumbs keep two steps (20) apart
 * (`minStepsBetweenThumbs`), with `onValueCommit` once per press, drag or key;
 * `largeStep` moves 30 on Page keys.
 */
export function SliderMinGap() {
	const [value, setValue] = createSignal([20, 60])
	const [ended, setEnded] = createSignal('none')
	return (
		<>
			<Slider
				value={value()}
				onValueChange={(next) => setValue(next)}
				onValueCommit={(next) => setEnded(next.join('–'))}
				minStepsBetweenThumbs={2}
				step={10}
				largeStep={30}
				label="Price"
			/>
			<Readout name="slider">{value().join('–')}</Readout>
			<Readout name="slider-end">{ended()}</Readout>
		</>
	)
}

/**
 * A color rail, as the color picker's: no fill, a gradient track
 * (`trackStyles`) and a knob in the color it sits on (`thumbColor`,
 * `thumbBorderColor`), named by `aria-label`.
 */
export function SliderRail() {
	const [hue, setHue] = createSignal(200)
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				value={hue()}
				onValueChange={(next) => setHue(next)}
				max={360}
				showValue={false}
				hideFill
				thumbColor={`hsl(${hue()}, 100%, 50%)`}
				thumbBorderColor="rgba(255,255,255,0.9)"
				trackStyles={s.rail}
				aria-label="Hue"
			/>
			<Readout name="hue">{hue()}</Readout>
		</div>
	)
}

/**
 * Native attributes and handlers on the slider (the group). Key and press
 * handlers run before UI SDK's: "Blocked" cancels every key and press, so its
 * value never moves. `render` changes the group's element. "Swapped" switches
 * its key handler with a button and shows the phase each handler runs in.
 */
export function SliderNativeProps() {
	const [keys, setKeys] = createSignal('')
	const [presses, setPresses] = createSignal(0)
	const [handler, setHandler] = createSignal<'A' | 'B'>('A')
	const [phases, setPhases] = createSignal<string[]>([])
	// Counts on the group element itself (a `heard` property), not the app's
	// state, so a handler that runs on a slider already gone is seen.
	const count = (name: string) => (event: KeyboardEvent) => {
		const group = event.currentTarget as HTMLElement & {
			heard?: Record<string, number>
		}
		group.heard ??= {}
		group.heard[name] = (group.heard[name] ?? 0) + 1
	}
	// The phase each handler runs in (1 capturing, 3 bubbling) and its
	// currentTarget's slot.
	const phase = (name: string) => (event: Event) => {
		const slot = (event.currentTarget as HTMLElement).getAttribute('data-slot')
		setPhases((list) => [...list, `${name}:${event.eventPhase}:${slot}`])
	}
	return (
		<div {...stylex.props(s.column)}>
			<Slider
				id="native-slider"
				data-testid="native-slider"
				style={{ 'margin-inline-start': '4px' }}
				defaultValue={30}
				label="Sync"
				onKeyDown={(event) => setKeys((list) => list + event.key[0])}
			/>
			<Slider
				defaultValue={30}
				label="Blocked"
				onKeyDown={(event) => event.preventDefault()}
				onPointerDown={(event) => {
					setPresses((n) => n + 1)
					event.preventDefault()
				}}
			/>
			<Slider
				defaultValue={30}
				label="Rendered"
				render={(props) => <section {...props} data-testid="rendered-slider" />}
			/>
			{/* Each handler counts on the group it heard, so a run shows even on
			    a slider that is gone. */}
			<Slider
				defaultValue={30}
				label="Swapped"
				onKeyDown={handler() === 'A' ? count('a') : count('b')}
				onKeyUp={phase('keyup')}
				onPointerDown={phase('pointerdown')}
				onPointerMove={phase('pointermove')}
				onPointerUp={phase('pointerup')}
			/>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setHandler('B')}
			>
				Use handler B
			</button>
			<Readout name="keys">{keys()}</Readout>
			<Readout name="presses">{presses()}</Readout>
			<Readout name="phases">{[...new Set(phases())].join(' ')}</Readout>
		</div>
	)
}

/**
 * Labelling from outside: UI SDK's `Field` with a `FieldLabel` names the thumb
 * and focuses it on a click (UI SDK generates the thumb input's id, so a plain
 * `<label for>` cannot reach it).
 */
export function SliderField() {
	return (
		<div {...stylex.props(s.column)}>
			<Field>
				<FieldLabel>Brightness</FieldLabel>
				<Slider defaultValue={60} />
			</Field>
		</div>
	)
}

type ListLab = {
	steps: number[]
	value: number | number[]
	controlled: boolean
	vertical: boolean
	rtl: boolean
}

/**
 * Any value list (`steps`): a JSON list and a JSON value (a number, or an array
 * for a range), controlled or not, horizontal or vertical, left to right or
 * right to left, in a form with a Reset. The readouts show every
 * `onValueChange` and `onValueCommit` value as JSON, so the exact numbers
 * show.
 */
export function SliderValueList() {
	const [lab, setLab] = createSignal<ListLab>({
		steps: [0, 0.1, 0.25, 1 / 3, 1],
		value: 0.25,
		controlled: false,
		vertical: false,
		rtl: false,
	})
	// The fields start with the first lab and are the user's after that.
	const first = {
		steps: JSON.stringify([0, 0.1, 0.25, 1 / 3, 1]),
		value: '0.25',
	}
	const [changes, setChanges] = createSignal<string[]>([])
	const [commits, setCommits] = createSignal<string[]>([])
	let form!: HTMLFormElement
	const apply = (event: SubmitEvent) => {
		event.preventDefault()
		const data = new FormData(form)
		const parse = (name: string) => {
			try {
				return JSON.parse(String(data.get(name))) as unknown
			} catch {
				return undefined
			}
		}
		const steps = parse('steps')
		const value = parse('value')
		// Text that is not a list of numbers and a value leaves the lab as is.
		const numbers = (v: unknown) =>
			Array.isArray(v) && v.every((n) => typeof n === 'number')
		if (!numbers(steps)) return
		if (typeof value !== 'number' && !numbers(value)) return
		setChanges([])
		setCommits([])
		setLab({
			steps: steps as number[],
			value: value as number | number[],
			controlled: data.has('controlled'),
			vertical: data.has('vertical'),
			rtl: data.has('rtl'),
		})
	}
	const one = (lab: ListLab) => {
		const [value, setValue] = createSignal(lab.value)
		return (
			<form
				dir={lab.rtl ? 'rtl' : 'ltr'}
				{...stylex.props(lab.vertical ? s.tall : s.column)}
			>
				{/* `Slider<number>`: the lab's value is a number or an array. */}
				<Slider<number>
					value={lab.controlled ? (value() as number) : undefined}
					defaultValue={lab.controlled ? undefined : (lab.value as number)}
					steps={lab.steps}
					label="List"
					name="list"
					orientation={lab.vertical ? 'vertical' : 'horizontal'}
					onValueChange={(next) => {
						setChanges((list) => [...list, JSON.stringify(next)])
						if (lab.controlled) setValue(next)
					}}
					onValueCommit={(next) =>
						setCommits((list) => [...list, JSON.stringify(next)])
					}
				/>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</form>
		)
	}
	return (
		<div {...stylex.props(s.column)}>
			<form ref={form} onSubmit={apply} {...stylex.props(s.column)}>
				<label {...stylex.props(s.labField)}>
					Steps
					<input name="steps" value={first.steps} {...input()} />
				</label>
				<label {...stylex.props(s.labField)}>
					Value
					<input name="value" value={first.value} {...input()} />
				</label>
				<div {...stylex.props(s.row, s.wrap)}>
					<Checkbox name="controlled" label="Controlled" />
					<Checkbox name="vertical" label="Vertical" />
					<Checkbox name="rtl" label="Right to left" />
					<button type="submit" {...button({ variant: 'secondary' })}>
						Apply
					</button>
				</div>
			</form>
			<For each={[lab()]}>{(current) => one(current)}</For>
			<Readout name="changes">{JSON.stringify(changes())}</Readout>
			<Readout name="commits">{JSON.stringify(commits())}</Readout>
		</div>
	)
}
