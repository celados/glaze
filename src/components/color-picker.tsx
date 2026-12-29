import type { ColorFormat } from '@ui-sdk/solid/color'

import { formatColor, parseColor } from '@ui-sdk/solid/color'
import * as Sdk from '@ui-sdk/solid/color-picker'
import {
	createSignal,
	flush,
	For,
	omit,
	Show,
	untrack,
	type ComponentProps,
} from 'solid-js'

import type { ColorPickerStyleOptions } from '../stylex/color-picker'
import type { StyleArg } from '../stylex/compose'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { colorPickerStyle, colorPickerStyleList } from '../stylex/color-picker'
import { withStyleX } from '../stylex/compose'
import { IconChevronDown, IconPipette, IconX } from './icons'
import {
	Menu,
	MenuContent,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from './menu'
import { motion } from './motion'
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
	type PopoverContentProps,
	type PopoverProps,
} from './popover'
import { SurfaceProvider, useSurface } from './surface'

// Color Picker on UI SDK (docs/ui-sdk-migration/components/color-picker.md):
// UI SDK's root and model verbatim (`node_modules/@ui-sdk/solid/docs/
// components/color-picker.md`). UI SDK owns the color (any CSS color in, the
// value written in `format`), the space and its channels, the square and the
// rails (pointer capture, keys, the slider roles and names), the field's
// parsing, the alpha channel field, the eyedropper, the presets' listbox and
// the form input; Glaze renders Fluid Functionalism's panel and draws it, and
// holds the one thing UI SDK leaves to the app: which format the value is
// written in, switched from the panel's format menu. Two forms: the panel as a
// card (`ColorPicker`) and the panel in a Popover opened from a swatch or a
// field (`ColorPickerPopover`, UI SDK's Popover recipe). Built from public
// layers only: `primitives/color-picker`, `primitives/color`,
// `stylex/color-picker`, `motion/fluid/fluid-hover`, and the Menu, Popover
// and surface components.

type SizeName = NonNullable<ColorPickerStyleOptions['size']>

/** The panel's own props, shared by both forms. */
type PanelOwn = {
	/** Pins the panel to one density step; omitted, the size theme. */
	size?: SizeName
	/**
	 * The alpha rail and the alpha percent beside the field. Default `true`;
	 * `false` leaves both out (a pasted translucent color still keeps its alpha).
	 */
	alpha?: boolean
	/**
	 * The formats the format menu offers, in order. Default `['hex', 'srgb',
	 * 'hsl', 'oklch']` (HEX, RGB, HSL, OKLCH). One format or none hides the
	 * menu. Choosing one writes the color again in it (`onValueChange` with
	 * reason `imperative`), as FF re-emits.
	 */
	formats?: readonly ColorFormat[]
	/**
	 * The format at first, when `format` is not controlled. Omitted, UI SDK's
	 * default for the space: hex in HSV, the space's own syntax otherwise.
	 */
	defaultFormat?: ColorFormat
	/** Runs when the format menu picks a format; pair it with `format`. */
	onFormatChange?: (format: ColorFormat) => void
	/** Preset colors (any CSS color) in FF's swatch strip under the fields. */
	swatches?: readonly string[]
	/** The presets' list name. Default "Presets". */
	swatchesLabel?: string
	/**
	 * The text field's name. Default the format's name: "Hex", "RGB", "HSL",
	 * "OKLCH".
	 */
	inputLabel?: string
	/** The alpha percent field's name. Default "Alpha". */
	alphaLabel?: string
	/** The format menu's name, read before the format. Default "Format". */
	formatLabel?: string
	/** The format menu is open (controlled); pair it with `onFormatOpenChange`. */
	formatOpen?: boolean
	/** The format menu is open at first, when `formatOpen` is not controlled. */
	defaultFormatOpen?: boolean
	/** Runs when the format menu opens or closes. */
	onFormatOpenChange?: (open: boolean) => void
	/**
	 * The eyedropper's name. Default "Pick from screen". It shows only where the
	 * browser can pick from the screen.
	 */
	eyeDropperLabel?: string
}

type ColorPickerOwn = PanelOwn & {
	/** StyleX overrides for the root (the card), composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ColorPicker` props verbatim (docs: `@ui-sdk/solid`
 * `components/color-picker.md`): `value`, `defaultValue`, `onValueChange(value,
 * details)`, `onValueCommit(value, details)`, `space` (`"hsv"`, `"hsl"`,
 * `"srgb"`, `"oklch"`), `format` (controls the format menu), `gamut`, `name`,
 * `form`, `required`, `disabled`, `readOnly`, `controller`, `debug`, `render`
 * and the `<div>`'s attributes (`aria-label` names the group). `children` is
 * withheld: Glaze renders the panel; another structure (channel inputs, a
 * vertical rail) uses `@ui-sdk/solid/color-picker` with
 * `stylex/color-picker`.
 */
export type ColorPickerProps = Omit<
	ComponentProps<typeof Sdk.ColorPicker>,
	keyof ColorPickerOwn | 'children'
> &
	ColorPickerOwn

const panelOwn = [
	'size',
	'alpha',
	'formats',
	'defaultFormat',
	'onFormatChange',
	'swatches',
	'swatchesLabel',
	'inputLabel',
	'alphaLabel',
	'formatLabel',
	'formatOpen',
	'defaultFormatOpen',
	'onFormatOpenChange',
	'eyeDropperLabel',
] as const

/** Spaces whose square no gradient draws: UI SDK paints a canvas. */
const painted = new Set(['oklch', 'srgb'])

const defaultFormats: readonly ColorFormat[] = ['hex', 'srgb', 'hsl', 'oklch']

/** What UI SDK writes in each space when no format is given. */
const spaceFormat: Record<Sdk.ColorPickerSpace, ColorFormat> = {
	hsv: 'hex',
	hsl: 'hsl',
	srgb: 'srgb',
	oklch: 'oklch',
}

const formatNames: Partial<Record<ColorFormat, string>> = {
	hex: 'HEX',
	srgb: 'RGB',
	hsl: 'HSL',
	hwb: 'HWB',
	lab: 'LAB',
	lch: 'LCH',
	oklab: 'OKLAB',
	oklch: 'OKLCH',
}
/** FF's menu labels: HEX, RGB, HSL, OKLCH. */
const formatName = (format: ColorFormat) =>
	formatNames[format] ?? format.toUpperCase()

/** The 6-digit hex of a color, in capitals and without `#` (FF's trigger). */
function hexDigits(value: string) {
	const color = parseColor(value)
	return color
		? formatColor(color, 'hex').slice(1, 7).toUpperCase()
		: value.replace(/^#/, '').toUpperCase()
}

type PanelProps = PanelOwn &
	Pick<ColorPickerProps, 'format' | 'space' | 'disabled' | 'readOnly'>

/**
 * The format the value is written in: `format` when the app controls it, else
 * the panel's own pick. The menu re-emits the color in the new format through
 * the controller, once UI SDK has taken the format (a format alone does not
 * rewrite the value).
 */
function createFormat(
	props: PanelProps & Pick<ColorPickerProps, 'controller'>,
) {
	const [own, setOwn] = createSignal<ColorFormat | undefined>(
		untrack(() => props.defaultFormat),
	)
	const controller =
		untrack(() => props.controller) ?? Sdk.createColorPickerController()
	const written = () => props.format ?? own()
	const shown = () => written() ?? spaceFormat[props.space ?? 'hsv']
	const choose = (next: ColorFormat) => {
		if (next === shown()) return
		if (props.format === undefined) setOwn(next)
		props.onFormatChange?.(next)
		flush()
		const color = parseColor(controller.getValue())
		if (color)
			controller.setValue(formatColor(color, next), { reason: 'imperative' })
	}
	return { controller, written, shown, choose }
}

type Format = ReturnType<typeof createFormat>

/**
 * The panel's parts inside a root: the square, the rails, the format menu and
 * the eyedropper, the field and the alpha percent, the presets.
 */
function Panel(props: {
	panel: PanelProps
	format: Format
	look: () => ReturnType<typeof colorPickerStyle>
}) {
	// The panel's props object and the look accessor are fixed for its life.
	const p = untrack(() => props.panel)
	const look = untrack(() => props.look)
	const alpha = () => p.alpha ?? true
	const formats = () => p.formats ?? defaultFormats
	const menu = () => formats().length > 1
	const locked = () => !!p.disabled || !!p.readOnly
	const inputLabel = () =>
		p.inputLabel ??
		(props.format.shown() === 'hex' ? 'Hex' : formatName(props.format.shown()))
	const dropper = (square: boolean) => (
		<Sdk.ColorPickerEyeDropper
			aria-label={p.eyeDropperLabel ?? 'Pick from screen'}
			{...(square ? look().eyeDropperSquare() : look().eyeDropper())}
		>
			<IconPipette
				aria-hidden="true"
				strokeWidth={1.5}
				{...look().eyeDropperIcon()}
			/>
		</Sdk.ColorPickerEyeDropper>
	)
	const fields = () => (
		<>
			<span
				{...(alpha()
					? look().field()
					: look().field(...colorPickerStyleList().span))}
			>
				<Sdk.ColorPickerInput
					aria-label={inputLabel()}
					spellcheck={false}
					autocomplete="off"
					{...(props.format.shown() === 'hex'
						? look().hexInput()
						: look().input())}
				/>
			</span>
			<Show when={alpha()}>
				<span {...look().alphaField()}>
					<Sdk.ColorPickerChannelInput
						channel="alpha"
						aria-label={p.alphaLabel ?? 'Alpha'}
						size={3}
						{...look().alphaInput()}
					/>
					<span aria-hidden="true" {...look().suffix()}>
						%
					</span>
				</span>
			</Show>
		</>
	)
	return (
		<>
			<Sdk.ColorPickerArea {...look().area()}>
				<Show when={painted.has(p.space ?? 'hsv')}>
					<Sdk.ColorPickerAreaCanvas {...look().canvas()} />
				</Show>
				<Sdk.ColorPickerAreaThumb {...look().areaThumb()} />
			</Sdk.ColorPickerArea>
			<div {...look().rails()}>
				<Sdk.ColorPickerSlider
					channel="hue"
					{...look().slider(...colorPickerStyleList().hueRainbow)}
				>
					<Sdk.ColorPickerSliderThumb {...look().sliderThumb()} />
				</Sdk.ColorPickerSlider>
				<Show when={alpha()}>
					<Sdk.ColorPickerSlider channel="alpha" {...look().alphaSlider()}>
						<Sdk.ColorPickerSliderThumb {...look().sliderThumb()} />
					</Sdk.ColorPickerSlider>
				</Show>
			</div>
			<Show
				when={menu()}
				fallback={
					<div {...look().rowWithDropper()}>
						{dropper(true)}
						{fields()}
					</div>
				}
			>
				<div {...look().fields()}>
					<div {...look().row()}>
						<Menu
							size={p.size}
							open={p.formatOpen}
							defaultOpen={p.defaultFormatOpen}
							onOpenChange={(open) => p.onFormatOpenChange?.(open)}
						>
							<MenuTrigger
								disabled={locked()}
								aria-label={`${p.formatLabel ?? 'Format'} ${formatName(props.format.shown())}`}
								render={(trigger) => (
									<button {...trigger} {...look().formatTrigger()}>
										<span>{formatName(props.format.shown())}</span>
										<IconChevronDown
											aria-hidden="true"
											strokeWidth={1.5}
											{...look().formatChevron()}
										/>
									</button>
								)}
							/>
							<MenuContent
								align="start"
								styles={colorPickerStyleList().formatContent}
							>
								<MenuRadioGroup
									value={props.format.shown()}
									onValueChange={(next) =>
										props.format.choose(next as ColorFormat)
									}
								>
									<For each={formats()}>
										{(format) => (
											<MenuRadioItem
												value={format}
												label={formatName(format)}
												// FF's format menu closes on a pick; UI SDK's
												// radio rows stay open unless told.
												closeOnSelect
											/>
										)}
									</For>
								</MenuRadioGroup>
							</MenuContent>
						</Menu>
						{dropper(false)}
					</div>
					<div
						{...(props.format.shown() === 'hex'
							? look().row()
							: look().rowWide())}
					>
						{fields()}
					</div>
				</div>
			</Show>
			<Show when={p.swatches?.length}>
				<Sdk.ColorPickerSwatches
					aria-label={p.swatchesLabel ?? 'Presets'}
					{...look().swatches()}
					ref={motion((element: HTMLElement) =>
						attachFluidHover(element, {
							rows: '[role="option"]',
							highlight: look().swatchHighlight(),
						}),
					)}
				>
					<For each={p.swatches}>
						{(swatch) => (
							<Sdk.ColorPickerSwatchItem
								value={swatch}
								{...look().swatchItem()}
							>
								<span aria-hidden="true" {...look().swatchTile()} />
							</Sdk.ColorPickerSwatchItem>
						)}
					</For>
				</Sdk.ColorPickerSwatches>
			</Show>
		</>
	)
}

const own = [...panelOwn, 'styles'] as const

/**
 * A color picker panel, Fluid Functionalism's card: the square for two
 * channels, the hue and alpha rails, the format menu and the eyedropper, the
 * field that reads any CSS color with the alpha percent beside it, and presets.
 */
export function ColorPicker(props: ColorPickerProps) {
	const rest = omit(props, ...own, 'class', 'style', 'format', 'controller')
	// The card sits at least at level 3 and raises what opens from it (the
	// format menu) above itself (FF's pickerLevel).
	const level = Math.max(useSurface(), 3)
	const look = () => colorPickerStyle({ size: props.size, level })
	const format = createFormat(props)
	return (
		<Sdk.ColorPicker
			{...rest}
			format={format.written()}
			controller={format.controller}
			{...withStyleX(
				() =>
					look().root(
						...colorPickerStyleList({ size: props.size, level }).card,
						props.styles,
					),
				props,
			)}
		>
			<SurfaceProvider value={level}>
				<Panel panel={props} format={format} look={look} />
			</SurfaceProvider>
		</Sdk.ColorPicker>
	)
}

type ColorPickerPopoverOwn = PanelOwn & {
	/**
	 * The trigger: `field` (default, FF's) is a bordered button with the label,
	 * the color's tile and its hex; `swatch` is the color's tile alone, the size
	 * of a `colorSwatch()` preset, for a row of presets ending in a custom color.
	 */
	trigger?: 'field' | 'swatch'
	/**
	 * The trigger's label: shown before the tile on the `field` trigger, and the
	 * `swatch` trigger's accessible name (without it, the swatch is named by its
	 * color, like "vivid blue").
	 */
	triggerLabel?: string
	/** The `field` trigger shows the color's hex. Default `true`. */
	triggerShowValue?: boolean
	/**
	 * Rings the `swatch` trigger as the chosen swatch of its row (the custom
	 * color is the value), like a `colorSwatch()` with `aria-pressed`.
	 */
	triggerSelected?: boolean
	/**
	 * Adds a remove button inside the `field` trigger (FF's
	 * `triggerShowRemove`): the trigger becomes a field of two segments, the
	 * one that opens the panel and an X that runs this without opening it. The
	 * app drops the color (and usually the picker) itself.
	 */
	onRemove?: () => void
	/** The remove button's name. Default "Remove color". */
	removeLabel?: string
	/** The popover is open (controlled); pair it with `onOpenChange`. */
	open?: PopoverProps['open']
	/** The popover is open at first, when `open` is not controlled. */
	defaultOpen?: PopoverProps['defaultOpen']
	/** Runs when the popover opens or closes: `(open, details)`. */
	onOpenChange?: PopoverProps['onOpenChange']
	/**
	 * How the panel presents. Default `"auto"`: floating beside the trigger, and
	 * a sheet from the bottom on small touch screens (UI SDK decides each time it
	 * opens). `"popover"` or `"sheet"` pin one.
	 */
	presentation?: PopoverProps['presentation']
	/** The panel's side of the trigger. Default `"bottom"`, flipping to fit. */
	side?: PopoverContentProps['side']
	/** The panel's alignment to the trigger. Default `"start"` (FF). */
	align?: PopoverContentProps['align']
	/** StyleX overrides for the trigger, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * `ColorPicker`'s root props verbatim (UI SDK's `ColorPicker`: `value`,
 * `defaultValue`, `onValueChange`, `onValueCommit`, `space`, `format`, `gamut`,
 * `name`, `form`, `required`, `disabled`, `readOnly`, `controller`, `debug`,
 * the root `<div>`'s attributes; `aria-label` names the group), with the
 * panel's props and the popover's (`open`, `defaultOpen`, `onOpenChange`,
 * `presentation`, `side`, `align`). `children` and `render` are withheld:
 * Glaze renders the trigger and the panel.
 */
export type ColorPickerPopoverProps = Omit<
	ComponentProps<typeof Sdk.ColorPicker>,
	keyof ColorPickerPopoverOwn | 'children' | 'render'
> &
	ColorPickerPopoverOwn

const popoverOwn = [
	...panelOwn,
	'trigger',
	'triggerLabel',
	'triggerShowValue',
	'triggerSelected',
	'onRemove',
	'removeLabel',
	'open',
	'defaultOpen',
	'onOpenChange',
	'presentation',
	'side',
	'align',
	'styles',
] as const

/**
 * The color picker in a popover (UI SDK's recipe: a Popover inside the
 * picker's root): a trigger showing the color, the swatch alone or FF's field,
 * opens the full panel. Floating beside the trigger, or a sheet on a small
 * touch screen. The root is an inline group around the trigger; the value, its
 * form input and the controller are the root's, so the trigger and the panel
 * edit and show one color.
 */
export function ColorPickerPopover(props: ColorPickerPopoverProps) {
	const rest = omit(
		props,
		...popoverOwn,
		'class',
		'style',
		'format',
		'controller',
	)
	const look = () => colorPickerStyle({ size: props.size })
	const list = () => colorPickerStyleList({ size: props.size })
	const format = createFormat(props)
	// FF's `triggerShowRemove`: the field trigger and an X, one field.
	const removable = () => props.trigger !== 'swatch' && !!props.onRemove
	const [field, setField] = createSignal<HTMLElement>()
	const segments = motion((element: HTMLElement) =>
		attachFluidHover(element, {
			axis: 'x',
			rows: ':scope > button',
			gapClick: false,
			highlight: look().segmentHighlight(),
		}),
	)
	// The field trigger's content: the label, the color's tile and its hex.
	const fieldContent = () => (
		<>
			<Show when={props.triggerLabel}>
				<span {...look().triggerLabel()}>{props.triggerLabel}</span>
			</Show>
			<Sdk.ColorPickerSwatch {...look().triggerSwatch()}>
				{(state) => (
					<>
						<span {...look().triggerTile()} />
						<Show when={props.triggerShowValue ?? true}>
							<span>{hexDigits(state.value)}</span>
						</Show>
					</>
				)}
			</Sdk.ColorPickerSwatch>
		</>
	)
	return (
		<Sdk.ColorPicker
			{...rest}
			format={format.written()}
			controller={format.controller}
			{...withStyleX(() => look().root(...list().inline), props)}
		>
			<Popover
				open={props.open}
				defaultOpen={props.defaultOpen}
				onOpenChange={props.onOpenChange}
				presentation={props.presentation ?? 'auto'}
			>
				<Show
					when={removable()}
					fallback={
						<PopoverTrigger
							disabled={props.disabled}
							aria-label={
								props.trigger === 'swatch' ? props.triggerLabel : undefined
							}
							data-selected={
								props.trigger === 'swatch' && props.triggerSelected
									? ''
									: undefined
							}
							render={(trigger) => (
								<Show
									when={props.trigger === 'swatch'}
									fallback={
										<button {...trigger} {...look().fieldTrigger(props.styles)}>
											{fieldContent()}
										</button>
									}
								>
									<button {...trigger} {...look().swatchButton(props.styles)}>
										<Sdk.ColorPickerSwatch {...look().swatchButtonTile()} />
									</button>
								</Show>
							)}
						/>
					}
				>
					<span
						ref={(element: HTMLElement | null) => {
							setField(element ?? undefined)
							segments(element)
						}}
						{...look().removableField(props.styles)}
					>
						<PopoverTrigger
							disabled={props.disabled}
							render={(trigger) => (
								<button {...trigger} {...look().segmentTrigger()}>
									{fieldContent()}
								</button>
							)}
						/>
						<button
							type="button"
							aria-label={props.removeLabel ?? 'Remove color'}
							disabled={props.disabled}
							onClick={() => props.onRemove?.()}
							{...look().removeSegment()}
						>
							<IconX
								aria-hidden="true"
								strokeWidth={1.5}
								{...look().removeIcon()}
							/>
						</button>
					</span>
				</Show>
				<PopoverContent
					anchor={removable() ? field() : undefined}
					side={props.side}
					align={props.align ?? 'start'}
					size={props.size}
					styles={list().popover}
					contentStyles={list().popoverBody}
				>
					<div {...look().root(...list().bare)}>
						<Panel panel={props} format={format} look={look} />
					</div>
				</PopoverContent>
			</Popover>
		</Sdk.ColorPicker>
	)
}

export {
	createColorPickerController,
	type Color,
	type ColorChannel,
	type ColorFormat,
	type ColorGamut,
	type ColorPickerController,
	type ColorPickerSpace,
	type ColorPickerState,
	type ColorPickerValueChangeDetails,
	type ColorPickerValueChangeReason,
	type ColorPickerValueCommitDetails,
} from '@ui-sdk/solid/color-picker'
