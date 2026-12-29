import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { Badge } from '../../src/components/badge'
import { Card, CardContent } from '../../src/components/card'
import { Checkbox } from '../../src/components/checkbox'
import { ColorPicker } from '../../src/components/color-picker'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
	FieldControl,
} from '../../src/components/field'
import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '../../src/components/progress'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { Switch } from '../../src/components/switch'
import { region, type RegionMode } from '../../src/styles/regions'
import { brands, type BrandId } from '../../src/styles/theme-catalog'
import { themes } from '../../src/styles/themes.stylex'
import { brand } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'

// The region oracle (docs/color-regions.md, plan step 3): every ground × the
// stock brands (every catalog brand but `default`) × mode, each region holding the components the proof is
// about, as an app writes them: a Button (primary and secondary), a checked
// and an off Switch, a checked Checkbox, a Badge, a Progress bar, a Field with
// an error (on `solid` inside a clickable Card, which returns to the page), an
// open Select and a standalone ColorPicker panel. The
// gray is inherited from a page region per mode, the documented use.
// tests/storybook/region-oracle.spec.ts measures what is painted.

const styles = stylex.create({
	mode: { display: 'grid', gap: 8, padding: 8 },
	case: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'flex-start',
		gap: 12,
		padding: 12,
		// Room for the open list, which renders in place under its trigger.
		paddingBottom: 200,
	},
	ring: { display: 'block', width: 12, height: 12 },
})

const modes = [
	['light', 'light'],
	['dark', 'dark'],
	['system-light', 'system'],
	['system-dark', 'system'],
] as const satisfies readonly (readonly [string, RegionMode])[]

const grounds = ['page', 'tint', 'solid'] as const

const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
]

function ErrorField() {
	return (
		<Field name="handle" invalid>
			<FieldLabel>Handle</FieldLabel>
			<FieldControl defaultValue="ada" />
			<FieldDescription>Letters and digits</FieldDescription>
			<FieldError match>That handle is taken.</FieldError>
		</Field>
	)
}

/** A clickable Card: on `solid` it returns to the page. */
function SolidCard() {
	return (
		<Card data-probe="card" label="Open the card" onClick={() => {}}>
			<CardContent>
				<ErrorField />
			</CardContent>
		</Card>
	)
}

function Case(props: {
	ground: (typeof grounds)[number]
	id: Exclude<BrandId, 'default'>
	mode: string
	bundle: RegionMode
	pointer: boolean
}) {
	const attrs = () =>
		stylex.attrs(
			...region({
				ground: props.ground,
				brand: brands[props.id],
				mode: props.bundle,
			}),
			styles.case,
		)
	// The pointer form holds only what the pointer moves over: the open lists
	// and pickers listen to every pointer event, which makes each step slow.
	return (
		<section
			data-case={`${props.ground}/${props.id}/${props.mode}`}
			{...attrs()}
		>
			<button type="button" data-probe="primary" {...button()}>
				Primary
			</button>
			<Show
				when={
					props.ground === 'solid' || (props.pointer && props.ground === 'page')
				}
			>
				<SolidCard />
			</Show>
			<Show when={!props.pointer}>
				<button
					type="button"
					data-probe="secondary"
					{...button({ variant: 'secondary' })}
				>
					Secondary
				</button>
				<Switch data-probe="switch" label="Switch" defaultChecked />
				<Switch data-probe="switch-off" label="Off" />
				<Checkbox data-probe="checkbox" label="Checkbox" defaultChecked />
				<Badge data-probe="badge">Badge</Badge>
				<Progress data-probe="progress" value={60} aria-label="Progress">
					<ProgressTrack>
						<ProgressIndicator />
					</ProgressTrack>
				</Progress>
				<i
					data-probe="focus-ring"
					{...stylex.attrs(styles.ring)}
					style={{ 'background-color': brand.focusRing }}
				/>
				<Show when={props.ground !== 'solid'}>
					<ErrorField />
				</Show>
				<Select items={fruits} open placeholder="Fruit" defaultValue="apple">
					<SelectTrigger aria-label="Fruit" data-probe="select" />
					<SelectContent />
				</Select>
				<ColorPicker
					data-probe="picker"
					aria-label="Color"
					defaultValue="#6B97FF"
				/>
			</Show>
		</section>
	)
}

/**
 * Every case; with `pointer`, each in its pointer form: the primary Button,
 * and the clickable Card on `solid` and on the page (its twin).
 */
export function RegionOracleProbe(props: { pointer?: boolean }) {
	const ids = (Object.keys(brands) as BrandId[]).filter(
		(id): id is Exclude<BrandId, 'default'> => id !== 'default',
	)
	return (
		<div data-region-oracle data-brands={ids.length}>
			<For each={modes}>
				{([mode, bundle]) => (
					<div
						{...stylex.attrs(
							...region({ gray: themes, mode: bundle }),
							styles.mode,
						)}
						style={
							bundle === 'system'
								? { 'color-scheme': mode.endsWith('dark') ? 'dark' : 'light' }
								: undefined
						}
					>
						<For each={grounds}>
							{(ground) => (
								<For each={ids}>
									{(id) => (
										<Case
											ground={ground}
											id={id}
											mode={mode}
											bundle={bundle}
											pointer={!!props.pointer}
										/>
									)}
								</For>
							)}
						</For>
					</div>
				)}
			</For>
		</div>
	)
}
