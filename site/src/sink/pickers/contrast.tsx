import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import { IconCheck, IconWandSparkles, IconX } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	contrastRatio,
	formatColor,
	isInGamut,
	mixColor,
	parseColor,
	toGamut,
	type Color,
} from '@ui-sdk/core/color'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, For, Show } from 'solid-js'

import { readableInk } from './shared'

const levels = [
	{ name: 'AA Large', min: 3 },
	{ name: 'AA', min: 4.5 },
	{ name: 'AAA', min: 7 },
]

function liftContrast(text: Color, ground: Color, target: number) {
	const toward = readableInk(ground)
	const hexAt = (amount: number) =>
		formatColor(toGamut(mixColor(text, toward, amount)), 'hex')
	let low = 0
	let high = 1
	for (let step = 0; step < 16; step++) {
		const middle = (low + high) / 2
		if (contrastRatio(parseColor(hexAt(middle))!, ground) >= target) {
			high = middle
		} else {
			low = middle
		}
	}
	return hexAt(high)
}

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: '100%',
		maxWidth: 300,
	},
	sample: {
		paddingBlock: 16,
		paddingInline: 18,
		borderRadius: shape.panel,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		transitionProperty: 'background-color, color',
		transitionDuration: motion.moderateDuration,
	},
	paint: (background: string, ink: string) => ({
		backgroundColor: background,
		color: ink,
	}),
	sampleHead: {
		margin: '0 0 6px',
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		lineHeight: 1.25,
	},
	sampleBody: { margin: 0, fontSize: typography.fontSize4, lineHeight: 1.45 },
	score: { display: 'flex', flexDirection: 'column', gap: 10 },
	ratio: {
		margin: 0,
		fontSize: typography.fontSize9,
		lineHeight: 1,
		letterSpacing: '-0.02em',
		fontVariantNumeric: 'tabular-nums',
	},
	unit: { color: colors.mutedForeground, fontSize: typography.fontSize8 },
	levels: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: 6,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	level: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		height: 24,
		paddingInline: '7px 9px',
		borderRadius: shape.round,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':is([data-pass])': 'none',
		},
		backgroundColor: { default: null, ':is([data-pass])': success.soft },
		color: {
			default: colors.mutedForeground,
			':is([data-pass])': success.text,
		},
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	fields: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
	label: { display: 'inline-flex', alignItems: 'center', gap: 6 },
	dot: {
		flex: 'none',
		width: 10,
		height: 10,
		borderRadius: shape.round,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	dotFill: (color: string) => ({ backgroundColor: color }),
	mono: { fontFamily: font.mono, minWidth: 0 },
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 10,
	},
	note: {
		margin: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
})

/** A text field holding a CSS color, keeping the last one that parsed. */
function createColorText(initial: string) {
	const [text, setText] = createSignal(initial)
	const [color, setColor] = createSignal(parseColor(initial)!)
	const update = (next: string) => {
		setText(next)
		const parsed = parseColor(next)
		if (parsed) setColor(parsed)
	}
	return { text, color, update }
}

function ColorField(props: {
	label: string
	value: string
	onValueChange: (value: string) => void
}) {
	const color = () => parseColor(props.value)
	return (
		<Field invalid={color() ? undefined : true}>
			<FieldLabel>
				<span {...stylex.attrs(s.label)}>
					<span
						aria-hidden="true"
						{...stylex.attrs(
							s.dot,
							s.dotFill(color() ? formatColor(color()!) : 'transparent'),
						)}
					/>
					{props.label}
				</span>
			</FieldLabel>
			<FieldControl
				value={props.value}
				onInput={(event) => props.onValueChange(event.currentTarget.value)}
				spellcheck={false}
				autocomplete="off"
				styles={s.mono}
			/>
		</Field>
	)
}

export default function ContrastCheck() {
	const fore = createColorText('#8b8d98')
	const back = createColorText('#fdfcf9')
	const ratio = () => contrastRatio(fore.color(), back.color())
	const passesAA = () => ratio() >= 4.5
	const isWide = () => !isInGamut(fore.color()) || !isInGamut(back.color())
	return (
		<div {...stylex.attrs(s.root)}>
			<div
				{...stylex.attrs(
					s.sample,
					s.paint(formatColor(back.color()), formatColor(fore.color())),
				)}
			>
				<p {...stylex.attrs(s.sampleHead)}>Your order is on its way.</p>
				<p {...stylex.attrs(s.sampleBody)}>
					Track it any time from Orders. We’ll text you when it’s close.
				</p>
			</div>
			<div {...stylex.attrs(s.score)}>
				<p {...stylex.attrs(s.ratio)} aria-live="polite">
					{ratio().toFixed(2)}
					<span {...stylex.attrs(s.unit)}>: 1</span>
				</p>
				<ul {...stylex.attrs(s.levels)} aria-label="WCAG levels">
					<For each={levels}>
						{(level) => (
							<li
								{...stylex.attrs(s.level)}
								data-pass={ratio() >= level.min ? '' : undefined}
							>
								<Show
									when={ratio() >= level.min}
									fallback={<IconX size={12} aria-label="Fails" />}
								>
									<IconCheck size={12} aria-label="Passes" />
								</Show>
								{level.name}
							</li>
						)}
					</For>
				</ul>
			</div>
			<div {...stylex.attrs(s.fields)}>
				<ColorField
					label="Text"
					value={fore.text()}
					onValueChange={fore.update}
				/>
				<ColorField
					label="Background"
					value={back.text()}
					onValueChange={back.update}
				/>
			</div>
			<div {...stylex.attrs(s.foot)}>
				<p {...stylex.attrs(s.note)}>
					{isWide()
						? 'Outside sRGB; checked as given.'
						: passesAA()
							? 'Body text reads clearly.'
							: 'Too faint for body text.'}
				</p>
				<Button
					{...button({ leadingIcon: true })}
					disabled={passesAA()}
					onClick={() =>
						fore.update(liftContrast(fore.color(), back.color(), 4.5))
					}
				>
					<IconWandSparkles aria-hidden="true" {...buttonStyle().icon()} />
					Fix text
				</Button>
			</div>
		</div>
	)
}
