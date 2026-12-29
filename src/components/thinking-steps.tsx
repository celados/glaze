import type { JSX } from '@solidjs/web'

import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/collapsible'
import {
	children,
	createContext,
	createMemo,
	createSignal,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { ThinkingStepsStyleOptions } from '../stylex/thinking-steps'
import type { BadgeProps } from './badge'

import {
	attachThinkingImage,
	attachThinkingSource,
	attachThinkingStep,
} from '../motion/fluid/thinking-steps'
import { mergeStyle, withStyleX } from '../stylex/compose'
import { thinkingStepsStyle } from '../stylex/thinking-steps'
import { Badge } from './badge'
import { IconChevronRight, IconDot } from './icons'
import { motion } from './motion'

/**
 * `complete` (the default), `active` (in progress: the label shimmers),
 * `pending` (not rendered yet), `upcoming` (planned, not started: shown, but
 * quiet) and `error` (it failed: the label and glyph in the danger color).
 */
export type StepStatus =
	| 'complete'
	| 'active'
	| 'pending'
	| 'upcoming'
	| 'error'

const join = (attrs: { class?: string }, custom?: string) =>
	[attrs.class, custom].filter(Boolean).join(' ')

// The header and the nested details are UI SDK's Collapsible
// (src/primitives/collapsible.ts), composed directly: UI SDK owns the open state, the
// button, `aria-expanded` / `aria-controls`, the keys, mounting and the panel's
// measured height. ThinkingSteps adds its look (the row, the label's weight,
// the chevron, the hover fill, the panel's height motion), all CSS on UI SDK's
// attributes (`@celados/glaze/stylex/thinking-steps`).

type Styled = {
	/** StyleX overrides on the part, composed after Glaze's. */
	styles?: StyleArg
	class?: string
}

const look = thinkingStepsStyle()

/** Whether the nearest ThinkingSteps root is running: its header shimmers. */
const RunningContext = createContext<() => boolean>(() => false)

/**
 * The label of a disclosure row: an invisible semibold copy reserves the width,
 * the visible text takes the weight while the row is open (its trigger's
 * `data-open`), the chevron after it.
 */
function RowLabel(props: {
	children?: JSX.Element
	chevron: 'chevron' | 'detailsChevron'
	/** Shimmer the label: the work behind this row is still going. */
	running?: boolean
	/** Muted text after the label: a duration, a count. */
	meta?: JSX.Element
}) {
	// Resolved once: the test and the body share one copy of the meta's JSX. The
	// label itself is rendered twice on purpose (the ghost reserves the width).
	const meta = children(() => props.meta)
	return (
		<span {...look.labelCell()}>
			<span {...look.labelGrid()}>
				<span aria-hidden="true" {...look.ghost()}>
					{props.children}
				</span>
				<span {...(props.running ? look.labelRunning() : look.labelText())}>
					{props.children}
				</span>
			</span>
			<Show when={meta() != null && meta() !== false}>
				<span {...look.meta()}>{meta()}</span>
			</Show>
			<IconChevronRight aria-hidden="true" {...look[props.chevron]()} />
		</span>
	)
}

/**
 * The disclosure's panel: kept mounted (hidden once closed) so the steps keep
 * their state, its height animated in CSS, padded text inside.
 */
function Panel(props: { children?: JSX.Element }) {
	return (
		<Sdk.CollapsiblePanel keepMounted {...look.panel()}>
			<div {...look.inner()}>{props.children}</div>
		</Sdk.CollapsiblePanel>
	)
}

type DisclosureOwn = Styled & {
	/** Pins the rows to one density step; omitted, they follow the size theme. */
	size?: ThinkingStepsStyleOptions['size']
}

/**
 * UI SDK's `Collapsible` props verbatim (docs: `@ui-sdk/solid`
 * `components/collapsible.md`): `open` / `defaultOpen` / `onOpenChange(open,
 * details)`, `onOpenChangeComplete(open)`, `disabled`, `controller`, `render`
 * and the root `<div>`'s attributes and handlers.
 */
export type ThinkingStepsProps = Omit<
	ComponentProps<typeof Sdk.Collapsible>,
	keyof DisclosureOwn | 'children'
> &
	DisclosureOwn & {
		/** @default true */
		defaultOpen?: boolean
		/**
		 * The work is still going. The header label shimmers, and the list is open
		 * while it runs and closes when it ends, until the reader opens or closes
		 * it by hand: their choice then holds. `open` still wins over it. Leave
		 * undefined for a list that only follows `defaultOpen`.
		 */
		running?: boolean
		/** The header and the content. */
		children?: JSX.Element
	}

/**
 * Fluid Functionalism ThinkingSteps: a chain-of-thought display, a collapsible
 * list of steps with a connector line, source badges and inline images. It is
 * UI SDK's Collapsible, so UI SDK owns the open state, `aria-expanded` and the
 * keys.
 */
export function ThinkingSteps(props: ThinkingStepsProps) {
	const rest = omit(
		props,
		'size',
		'defaultOpen',
		'running',
		'onOpenChange',
		'open',
		'styles',
		'class',
		'style',
	)
	// The reader's own toggle, undefined until they make one. It wins over
	// `running`, which wins over `defaultOpen`. Only with `running` is the
	// collapsible driven through its `open`; without it UI SDK keeps the state.
	const [manual, setManual] = createSignal<boolean | undefined>(undefined)
	const open = () =>
		props.open ??
		(props.running === undefined ? undefined : (manual() ?? props.running))
	return (
		<RunningContext value={() => props.running === true}>
			<Sdk.Collapsible
				{...rest}
				open={open()}
				// One of the two: `running` drives the collapsible through `open`.
				defaultOpen={
					open() === undefined ? (props.defaultOpen ?? true) : undefined
				}
				onOpenChange={(next, details) => {
					setManual(next)
					props.onOpenChange?.(next, details)
				}}
				{...withStyleX(
					() => thinkingStepsStyle({ size: props.size }).root(props.styles),
					props,
				)}
			/>
		</RunningContext>
	)
}

/**
 * UI SDK's `CollapsibleTrigger` props (`render`, and the `<button>`'s
 * attributes and handlers, which land on it).
 */
export type ThinkingStepsHeaderProps = Omit<
	ComponentProps<typeof Sdk.CollapsibleTrigger>,
	keyof Styled | 'children'
> &
	Styled & {
		/** @default 'Thinking' */
		children?: JSX.Element
		/** Muted text after the label: how long it took, how many steps. */
		meta?: JSX.Element
	}

/** The row that opens and closes the steps. */
export function ThinkingStepsHeader(props: ThinkingStepsHeaderProps) {
	const rest = omit(props, 'styles', 'class', 'style', 'children', 'meta')
	const running = useContext(RunningContext)
	return (
		<Sdk.CollapsibleTrigger
			{...rest}
			{...withStyleX(() => look.trigger(props.styles), props)}
		>
			<RowLabel chevron="chevron" running={running()} meta={props.meta}>
				{props.children ?? 'Thinking'}
			</RowLabel>
		</Sdk.CollapsibleTrigger>
	)
}

export type ThinkingStepsContentProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class'
> &
	Styled

/** The steps' panel: its height springs to the measured content. */
export function ThinkingStepsContent(props: ThinkingStepsContentProps) {
	const rest = omit(props, 'class', 'styles', 'children')
	const attrs = () => look.content(props.styles)
	return (
		<Panel>
			<div
				{...rest}
				{...attrs()}
				class={join(attrs(), props.class)}
				style={mergeStyle(attrs().style, props.style)}
			>
				{props.children}
			</div>
		</Panel>
	)
}

type ThinkingStepOwn = {
	/** The step's glyph; defaults to a dot. */
	icon?: IconComponent
	/** `false` swaps the glyph for a small dot. @default true */
	showIcon?: boolean
	label: string
	/** Muted text after the label: a duration, a count, a diff stat. */
	meta?: JSX.Element
	description?: string
	/**
	 * `active` shimmers the label, `pending` renders nothing yet, `upcoming`
	 * shows a planned step quietly, `error` reads in the danger color.
	 *
	 * @default 'complete'
	 */
	status?: StepStatus
	/** Seconds before the step's content fades in. @default 0.08 */
	delay?: number
	/** The last step draws no connector line. */
	isLast?: boolean
	class?: string
	/** StyleX overrides on the step, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

/** Native attributes and handlers land on the step's outer `<div>`. */
export type ThinkingStepProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof ThinkingStepOwn | 'ref'
> &
	ThinkingStepOwn

/**
 * One step. It opens its own space on the slow spring, then fades its content
 * in; a step that is still `pending` is not rendered.
 */
export function ThinkingStep(props: ThinkingStepProps) {
	const status = () => props.status ?? 'complete'
	return (
		<Show when={status() !== 'pending'}>
			<StepBody {...props} />
		</Show>
	)
}

function StepBody(props: ThinkingStepProps) {
	const native = omit(
		props,
		'icon',
		'showIcon',
		'label',
		'meta',
		'description',
		'status',
		'delay',
		'isLast',
		'class',
		'styles',
		'children',
	)
	const delay = createMemo(() => props.delay)
	const attach = motion((element: HTMLElement) =>
		attachThinkingStep(element, { delay: delay() }),
	)
	const active = () => props.status === 'active'
	const state = () =>
		thinkingStepsStyle({
			active: active(),
			error: props.status === 'error',
			upcoming: props.status === 'upcoming',
		})
	const meta = children(() => props.meta)
	const attrs = () => look.step(props.styles)
	const Icon = dynamic(() => props.icon ?? IconDot)
	return (
		<div
			{...native}
			data-thinking-step=""
			ref={attach}
			{...attrs()}
			class={join(attrs(), props.class)}
			style={mergeStyle(attrs().style, props.style)}
		>
			<div data-thinking-step-body="" {...look.stepBody()}>
				<div {...look.row()}>
					<div {...look.iconColumn()}>
						<div {...look.iconBox()}>
							<Show
								when={props.showIcon ?? true}
								fallback={
									<div {...look.dotBox()}>
										<div {...look.dot()} />
									</div>
								}
							>
								<Icon size={14} strokeWidth={1.5} {...state().icon()} />
							</Show>
						</div>
						{/* The line stretches from the icon to the bottom of the step. */}
						<Show when={!props.isLast}>
							<div {...look.line()} />
						</Show>
					</div>
					<div {...look.text()}>
						<span {...look.labelRow()}>
							<span {...state().label()}>
								{props.label}
								{active() && '…'}
							</span>
							<Show when={meta() != null && meta() !== false}>
								<span {...look.stepMeta()}>{meta()}</span>
							</Show>
						</span>
						<Show when={props.description}>
							<span {...look.description()}>{props.description}</span>
						</Show>
						{props.children}
					</div>
				</div>
			</div>
		</div>
	)
}

type ThinkingStepDetailsOwn = {
	summary: string
	details?: readonly string[]
	/** @default false */
	defaultOpen?: boolean
	class?: string
	/** StyleX overrides on the disclosure, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

/**
 * UI SDK's `Collapsible` props verbatim; native attributes and handlers land on
 * the disclosure root.
 */
export type ThinkingStepDetailsProps = Omit<
	ComponentProps<typeof Sdk.Collapsible>,
	keyof ThinkingStepDetailsOwn
> &
	ThinkingStepDetailsOwn

/** A nested disclosure inside a step, for what the step looked at. */
export function ThinkingStepDetails(props: ThinkingStepDetailsProps) {
	const native = omit(
		props,
		'summary',
		'details',
		'defaultOpen',
		'class',
		'style',
		'styles',
		'children',
	)
	return (
		<Sdk.Collapsible
			{...native}
			defaultOpen={props.defaultOpen ?? false}
			{...withStyleX(() => look.details(props.styles), props)}
		>
			<Sdk.CollapsibleTrigger {...look.detailsTrigger()}>
				<RowLabel chevron="detailsChevron">{props.summary}</RowLabel>
			</Sdk.CollapsibleTrigger>
			<Panel>
				<div {...look.detailsBody()}>
					<For each={props.details}>
						{(item) => <span {...look.detail()}>{item}</span>}
					</For>
					{props.children}
				</div>
			</Panel>
		</Sdk.Collapsible>
	)
}

export type ThinkingStepSourcesProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class'
> &
	Styled

/** A wrapping row of source badges. */
export function ThinkingStepSources(props: ThinkingStepSourcesProps) {
	const rest = omit(props, 'class', 'styles', 'children')
	const attrs = () => look.sources(props.styles)
	return (
		<div
			{...rest}
			{...attrs()}
			class={join(attrs(), props.class)}
			style={mergeStyle(attrs().style, props.style)}
		>
			{props.children}
		</div>
	)
}

type ThinkingStepSourceOwn = {
	/** @default 'gray' */
	color?: BadgeProps['color']
	/** Seconds before the badge enters. @default 0 */
	delay?: number
	class?: string
	/** StyleX overrides for the badge, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

/**
 * Native attributes and handlers land on the outer `<span>`; `class` and
 * `styles` style the badge inside it.
 */
export type ThinkingStepSourceProps = Omit<
	JSX.HTMLAttributes<HTMLSpanElement>,
	keyof ThinkingStepSourceOwn | 'ref'
> &
	ThinkingStepSourceOwn

/** One source: a small badge that scales in with a blur. */
export function ThinkingStepSource(props: ThinkingStepSourceProps) {
	const native = omit(props, 'color', 'delay', 'class', 'styles', 'children')
	const delay = createMemo(() => props.delay)
	const attach = motion((element: HTMLElement) =>
		attachThinkingSource(element, { delay: delay() }),
	)
	return (
		<span
			{...native}
			ref={attach}
			{...look.source()}
			style={mergeStyle(look.source().style, props.style)}
		>
			<Badge
				variant="solid"
				size="compact"
				color={props.color}
				class={props.class}
				styles={props.styles}
			>
				{props.children}
			</Badge>
		</span>
	)
}

type ThinkingStepImageOwn = {
	src: string
	/** @default '' */
	alt?: string
	caption?: string
	/** Seconds before the image enters. @default 0 */
	delay?: number
	class?: string
	/** StyleX overrides on the figure, composed after Glaze's. */
	styles?: StyleArg
}

/** Native attributes and handlers land on the figure's `<div>`. */
export type ThinkingStepImageProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof ThinkingStepImageOwn | 'children' | 'ref'
> &
	ThinkingStepImageOwn

/** An inline image with an optional caption, fading in while it unblurs. */
export function ThinkingStepImage(props: ThinkingStepImageProps) {
	const native = omit(
		props,
		'src',
		'alt',
		'caption',
		'delay',
		'class',
		'styles',
	)
	const delay = createMemo(() => props.delay)
	const attach = motion((element: HTMLElement) =>
		attachThinkingImage(element, { delay: delay() }),
	)
	const attrs = () => look.image(props.styles)
	return (
		<div
			{...native}
			ref={attach}
			{...attrs()}
			class={join(attrs(), props.class)}
			style={mergeStyle(attrs().style, props.style)}
		>
			<img src={props.src} alt={props.alt ?? ''} {...look.picture()} />
			<Show when={props.caption}>
				<span {...look.caption()}>{props.caption}</span>
			</Show>
		</div>
	)
}
