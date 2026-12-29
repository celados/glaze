import type { JSX } from '@solidjs/web'

import { Button } from '@celados/glaze/button'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button as ButtonPrimitive } from '@ui-sdk/solid/button'
import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '@ui-sdk/solid/progress'
import {
	children,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	omit,
	Show,
} from 'solid-js'

import { stepsStyles as s } from './styles'

/** Where a step stands: before, at or after the current one. */
export type StepStatus = 'complete' | 'current' | 'upcoming'

export type StepsItem = {
	/** The step's name, shown beside its number. */
	label: string
	/**
	 * What the step shows while it is current. Every step's content stays
	 * mounted and only the current one is shown, so a field keeps what was typed
	 * in it when the reader goes back. When the step moves while focus is inside
	 * the panel it hides, focus moves to the new step's panel.
	 */
	content?: JSX.Element
	/**
	 * The step cannot be pressed in a non-linear flow (dimmed, out of the tab
	 * order). Back and Next still pass through it.
	 */
	disabled?: boolean
}

export type StepsProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children' | 'ref'
> & {
	/** The steps, in order. */
	items: readonly StepsItem[]
	/**
	 * The current step's index, controlled. `items.length` is the completed
	 * state: every step is complete and `completed` shows.
	 */
	step?: number
	/**
	 * The step to start on, uncontrolled.
	 * @default 0
	 */
	defaultStep?: number
	/** Called with the index Back, Next or a pressed step asks for. */
	onStepChange?: (step: number) => void
	/**
	 * Steps are passed in order: only Back and Next move, and the steps are a
	 * read-only list. Without it every step but a disabled one is a button that
	 * jumps to it.
	 * @default false
	 */
	linear?: boolean
	/**
	 * `vertical` puts the list in a column beside the content.
	 * @default 'horizontal'
	 */
	orientation?: 'horizontal' | 'vertical'
	/** Shown once every step is complete (`step === items.length`). */
	completed?: JSX.Element
	/**
	 * A 4px track under the content, filled to the share of steps complete.
	 * @default false
	 */
	progress?: boolean
	/**
	 * The Back and Next buttons under the content.
	 * @default true
	 */
	controls?: boolean
	/** @default 'Back' */
	prevLabel?: string
	/** @default 'Next' */
	nextLabel?: string
	/**
	 * Names the list of steps for screen readers.
	 * @default 'Steps'
	 */
	label?: string
	/** Pins the steps to one density step; omitted, they follow the size theme. */
	size?: 'default' | 'compact'
	class?: string
	/** StyleX overrides on the root, composed last. */
	styles?: stylex.StyleXStyles
}

const flag = (on: boolean) => (on ? '' : undefined)

/**
 * A multi-step flow in Fluid Functionalism's language: an ordered list of
 * steps with a numbered disc that fills with ink once the step is done,
 * hairline connectors between them, the current step's content, an optional
 * progress track, and Back and Next.
 *
 * The list is an `<ol>` whose current step carries `aria-current="step"`, not
 * a tab list: a wizard's steps are a process walked in order, not views
 * picked freely. In a linear flow the steps are text; in a non-linear one each
 * is a UI SDK Button. Back and Next are Glaze Buttons that stay focusable when
 * they turn disabled at either end, so a keyboard press never drops focus.
 */
export function Steps(props: StepsProps) {
	const rest = omit(
		props,
		'items',
		'step',
		'defaultStep',
		'onStepChange',
		'linear',
		'orientation',
		'completed',
		'progress',
		'controls',
		'prevLabel',
		'nextLabel',
		'label',
		'size',
		'class',
		'styles',
	)
	const id = createUniqueId()
	// The uncontrolled step: follows `defaultStep` if it changes, keeps writes.
	const [own, setOwn] = createSignal(() => props.defaultStep ?? 0)
	const count = () => props.items.length
	const clamp = (value: number) => Math.min(Math.max(value, 0), count())
	const step = createMemo(() => clamp(props.step ?? own()))
	const done = () => step() === count()
	const statusOf = (index: number): StepStatus =>
		index < step() ? 'complete' : index === step() ? 'current' : 'upcoming'
	const go = (next: number) => {
		const target = clamp(next)
		if (target === step()) return
		if (props.step === undefined) setOwn(target)
		props.onStepChange?.(target)
	}
	const labelId = (index: number) => `${id}-step-${index}`
	// Each step's panel, built once: whether there is a body and the body
	// itself read the same nodes (a second read of `content` builds a copy).
	const panels = children(() => (
		<For each={props.items}>
			{(item, index) => (
				<Show when={item.content}>
					{(content) => (
						<div
							role="group"
							aria-labelledby={labelId(index())}
							tabindex={-1}
							data-step={index()}
							hidden={index() !== step()}
							{...stylex.attrs(s.panel)}
						>
							{content()}
						</div>
					)}
				</Show>
			)}
		</For>
	))
	// Without content, track or buttons the list stands alone. `completed` is
	// tested with `in`: reading a JSX prop builds its nodes.
	const hasBody = () =>
		props.controls !== false ||
		props.progress === true ||
		'completed' in props ||
		panels.toArray().length > 0
	// A step that moves while focus is in the panel it hides (an app's own
	// Continue inside it) would drop focus on the page: it goes to the new
	// panel. Back and Next sit outside the panels and keep theirs.
	let body: HTMLDivElement | undefined
	const panelAt = (index: number) =>
		body?.querySelector<HTMLElement>(`:scope > [data-step="${index}"]`)
	createEffect(step, (next, previous) => {
		if (previous === undefined || previous === next) return
		if (panelAt(previous)?.contains(document.activeElement))
			panelAt(next)?.focus()
	})
	const announcement = () =>
		done()
			? 'All steps complete'
			: `Step ${step() + 1} of ${count()}: ${props.items[step()]?.label ?? ''}`

	const rootAttrs = () =>
		stylex.attrs(
			props.size && sizes[props.size],
			s.root,
			props.orientation === 'vertical' && s.rootVertical,
			props.styles,
		)
	return (
		<div {...rest} {...rootAttrs()} class={[rootAttrs().class, props.class]}>
			{/* `list-style: none` drops the list role in Safari outside a nav. */}
			<ol
				role="list"
				aria-label={props.label ?? 'Steps'}
				{...stylex.attrs(
					s.list,
					props.orientation === 'vertical' && s.listVertical,
				)}
			>
				<For each={props.items}>
					{(item, index) => {
						const status = () => statusOf(index())
						const marks = {
							get 'data-current'() {
								return flag(status() === 'current')
							},
							get 'data-complete'() {
								return flag(status() === 'complete')
							},
							get 'data-upcoming'() {
								return flag(status() === 'upcoming')
							},
						}
						const inner = () => (
							<>
								<span
									aria-hidden="true"
									{...marks}
									{...stylex.attrs(s.indicator)}
								>
									{index() + 1}
								</span>
								<span id={labelId(index())}>{item.label}</span>
								<Show when={status() === 'complete'}>
									<span {...stylex.attrs(s.srOnly)}>, completed</span>
								</Show>
							</>
						)
						return (
							<li
								{...stylex.attrs(
									s.item,
									props.orientation === 'vertical' && s.itemVertical,
								)}
							>
								<Show
									when={!props.linear}
									fallback={
										<span
											aria-current={status() === 'current' ? 'step' : undefined}
											{...marks}
											{...stylex.attrs(s.trigger)}
										>
											{inner()}
										</span>
									}
								>
									<ButtonPrimitive
										aria-current={status() === 'current' ? 'step' : undefined}
										disabled={item.disabled}
										onClick={() => {
											go(index())
										}}
										{...marks}
										{...stylex.attrs(s.trigger, s.pressable)}
									>
										{inner()}
									</ButtonPrimitive>
								</Show>
								<Show when={index() < count() - 1}>
									<span
										aria-hidden="true"
										data-complete={flag(status() === 'complete')}
										{...stylex.attrs(
											s.separator,
											props.orientation === 'vertical' && s.separatorVertical,
										)}
									/>
								</Show>
							</li>
						)
					}}
				</For>
			</ol>
			<Show when={hasBody()}>
				<div
					ref={(el) => {
						body = el
					}}
					{...stylex.attrs(s.body)}
				>
					{panels()}
					<Show when={props.completed}>
						{(completed) => (
							<div
								tabindex={-1}
								data-step={count()}
								hidden={!done()}
								{...stylex.attrs(s.panel)}
							>
								{completed()}
							</div>
						)}
					</Show>
					<Show when={props.progress}>
						<Progress
							value={count() === 0 ? 0 : (step() / count()) * 100}
							aria-label="Progress"
							{...stylex.attrs(s.progress)}
						>
							<ProgressTrack {...stylex.attrs(s.track)}>
								<ProgressIndicator {...stylex.attrs(s.fill)} />
							</ProgressTrack>
						</Progress>
					</Show>
					<Show when={props.controls !== false}>
						<div {...stylex.attrs(s.nav)}>
							<Button
								variant="tertiary"
								label={props.prevLabel ?? 'Back'}
								disabled={step() === 0}
								focusableWhenDisabled
								onClick={() => {
									go(step() - 1)
								}}
							/>
							<Button
								variant="primary"
								label={props.nextLabel ?? 'Next'}
								disabled={done()}
								focusableWhenDisabled
								onClick={() => {
									go(step() + 1)
								}}
							/>
						</div>
					</Show>
				</div>
			</Show>
			<span role="status" {...stylex.attrs(s.srOnly)}>
				{announcement()}
			</span>
		</div>
	)
}
