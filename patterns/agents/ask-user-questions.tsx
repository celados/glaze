import type { IconComponent } from '@celados/glaze/primitives/icon'
import type { JSX } from '@solidjs/web'

import { Button } from '@celados/glaze/button'
import { IconArrowLeft, IconArrowRight } from '@celados/glaze/icons'
import { KeyCaps } from '@celados/glaze/kbd'
import { motion } from '@celados/glaze/motion'
import { buttonStyle, buttonStyleList } from '@celados/glaze/stylex/button'
import { checkboxStyle } from '@celados/glaze/stylex/checkbox'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button as ButtonPrimitive } from '@ui-sdk/solid/button'
import { Checkbox, CheckboxGroup } from '@ui-sdk/solid/checkbox'
import { Field, FieldError } from '@ui-sdk/solid/field'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { Textarea } from '@ui-sdk/solid/textarea'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	Match,
	omit,
	Show,
	Switch,
	untrack,
} from 'solid-js'

import {
	chooseOption,
	markAnswered,
	markSkipped,
	optionKey,
	questionKey,
	toggleOption,
	writeOtherText,
	type AskUserAnswers,
	type AskUserQuestion,
} from './ask-user-questions-answers'
import { askUserQuestionsStyles as s } from './ask-user-questions-styles'
import {
	attachAskCard,
	attachAskNotice,
	attachAskRows,
	attachHeightMorph,
	attachMultiline,
	attachPop,
	type AskRows,
} from './ask-user-questions.motion'

export type {
	AskUserAnswer,
	AskUserAnswers,
	AskUserOption,
	AskUserQuestion,
} from './ask-user-questions-answers'

export type AskUserQuestionsProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class' | 'children' | 'onChange' | 'ref'
> & {
	questions: AskUserQuestion[]
	/** The step shown (controlled). */
	currentIndex?: number
	defaultCurrentIndex?: number
	onCurrentIndexChange?: (index: number) => void
	/**
	 * Answers by question id (controlled). Pass back the object `onAnswersChange`
	 * gave: one of the card's own writes, even a late one, never rolls it back.
	 * Any other object (a reset, a restored draft) replaces what it shows.
	 */
	answers?: AskUserAnswers
	defaultAnswers?: AskUserAnswers
	onAnswersChange?: (answers: AskUserAnswers) => void
	/** The last question was answered. */
	onComplete?: (answers: AskUserAnswers) => void
	onSkip?: (questionId: string, currentIndex: number) => void
	/** @default 'Skip' */
	skipLabel?: string
	/** Pins the flow to one density step; omitted, it follows the size theme. */
	size?: 'default' | 'compact'
	class?: string
	/** StyleX overrides on the card, composed last. */
	styles?: stylex.StyleXStyles
}

const group = checkboxStyle()
const layers = {
	highlight: group.groupHighlight(s.highlight),
	selected: group.groupSelected(s.selected),
	ring: group.groupRing(),
	hint: { class: stylex.attrs(s.hint).class },
}
// The Continue button carries custom content (its shortcut hint drops out
// under 640px), so it composes UI SDK's Button with the Button look; Back and
// Skip use Glaze's prebound Button.
const continueOptions = {
	variant: 'primary',
	size: 'compact',
	trailingIcon: true,
} as const
const continueButton = buttonStyle(continueOptions)
// The ⌘↵ hint is the Button's shortcut caps (KeyCaps, solid-variant tone).
const continueCaps = buttonStyleList(continueOptions).shortcutCap
// Desktop-only arrows (a physical arrow key steps back / skips); the slot
// vanishes under 640px together with its gap.
const ArrowLeftKey: IconComponent = (iconProps) => (
	<span {...stylex.attrs(s.keySlot)}>
		<IconArrowLeft {...iconProps} />
	</span>
)
const ArrowRightKey: IconComponent = (iconProps) => (
	<span {...stylex.attrs(s.keySlot)}>
		<IconArrowRight {...iconProps} />
	</span>
)
const footerPop = { scale: 0.85, fade: 0.1, exit: 'spring' } as const
const arrowPop = { scale: 0.6, fade: 0.08 } as const

/**
 * Fluid Functionalism AskUserQuestions as a pattern: a stepped question card
 * with numbered options (1-9 answer without focus), single or multi-select, a
 * free "other" row or a free-text question, an optional skip and back, and a
 * card that springs to each question's height. The rows are UI SDK's Radio and
 * Checkbox, the free text its Field and Textarea, the footer its Buttons; the
 * step state, the hotkeys and the Other row are this file's. Selected rows
 * merge into one background, hover and the keyboard share one highlight.
 * `currentIndex` and `answers` are controllable; `onComplete` receives every
 * answer when the last question is answered.
 */
export function AskUserQuestions(props: AskUserQuestionsProps) {
	const rest = omit(
		props,
		'questions',
		'currentIndex',
		'defaultCurrentIndex',
		'onCurrentIndexChange',
		'answers',
		'defaultAnswers',
		'onAnswersChange',
		'onComplete',
		'onSkip',
		'skipLabel',
		'size',
		'class',
		'styles',
	)
	const id = createUniqueId()

	// --- state: controlled or not -------------------------------------------
	const [internalIndex, setInternalIndex] = createSignal(
		untrack(() => props.defaultCurrentIndex ?? 0),
	)
	const index = createMemo(() =>
		props.currentIndex !== undefined ? props.currentIndex : internalIndex(),
	)
	// Set once the user moves between questions in this card: from then on a
	// free-text question takes focus as it appears (never on first mount, where
	// it would pull focus to a card the reader has not reached).
	let stepped = false
	const setIndex = (next: number) => {
		stepped = true
		if (props.currentIndex === undefined) setInternalIndex(next)
		props.onCurrentIndexChange?.(next)
	}
	// The card renders its own draft: the newest answers, written or adopted.
	// Writes land at the flush, and one handler can write twice (answer, then
	// advance): every write builds on `latest`, not on a read of `answers`.
	// Answers coming back from a controlled parent are adopted only when they
	// are not one of this card's own writes: a parent that echoes an older
	// write after a newer one (a late render, an async store) would otherwise
	// roll the card back, on screen and in the next write (c456e070: Other text
	// lost after a quick check). Any other object is the parent's own value (a
	// reset, a restore) and replaces the draft.
	const [answers, setAnswers] = createSignal<AskUserAnswers>(
		untrack(() => props.answers ?? props.defaultAnswers ?? {}),
	)
	let latest: AskUserAnswers = untrack(answers)
	const written = new WeakSet<AskUserAnswers>()
	createEffect(
		() => props.answers,
		(next) => {
			if (next === undefined || next === latest || written.has(next)) return
			latest = next
			setAnswers(next)
		},
	)
	const writeAnswers = (
		update: (previous: AskUserAnswers) => AskUserAnswers,
	) => {
		const next = update(latest)
		written.add(next)
		latest = next
		setAnswers(next)
		props.onAnswersChange?.(next)
		return next
	}

	// --- the question on screen ---------------------------------------------
	const total = createMemo(() => props.questions.length)
	const safeIndex = () =>
		Math.max(0, Math.min(index(), Math.max(0, total() - 1)))
	const question = createMemo(() => props.questions[safeIndex()])
	const qId = () => {
		const q = question()
		return q ? questionKey(q, safeIndex()) : ''
	}
	const selectedIds = () => answers()[qId()]?.selectedIds ?? []
	const otherText = () => answers()[qId()]?.otherText ?? ''
	const isMulti = () => !!question()?.multiSelect
	const isSkippable = () => question()?.skippable !== false
	const isFreeText = () => !!question()?.freeText
	const isFreeTextMultiline = () => question()?.freeTextMultiline !== false
	// freeText owns the whole answer area, so the inline Other row is off.
	const allowOther = () => !isFreeText() && !!question()?.allowOther
	const options = () => (isFreeText() ? [] : (question()?.options ?? []))
	const otherIndex = () => (allowOther() ? options().length : -1)
	const rowCount = () => options().length + (allowOther() ? 1 : 0)
	const stacked = () => question()?.layout === 'stacked'
	const chipPosition = () => question()?.chipPosition ?? 'right'
	const hasText = () => otherText().trim().length > 0
	const otherPlaceholder = () =>
		question()?.otherPlaceholder ?? 'Describe in your own words…'
	const otherLabel = () =>
		question()?.otherPlaceholder ?? 'Describe in your own words'

	const showBack = () => total() > 1 && safeIndex() > 0
	const showSkip = () => total() > 1 && isSkippable()
	// freeText commits through the same bottom button as multi-select.
	const showSubmit = () => isMulti() || isFreeText()
	const showFooter = () => showBack() || showSkip() || showSubmit()
	const [freeTextError, setFreeTextError] = createSignal<string | null>(null)
	createEffect(safeIndex, () => {
		setFreeTextError(null)
	})

	// --- keyboard focus across questions ------------------------------------
	// A question's rows are recreated, which drops focus to <body>. A user driving
	// with the keyboard gets the new first row so arrows keep routing here; a
	// mouse click does not (focus would show the ring).
	// The same holds for a keyboard commit from the footer or a text field
	// (Enter on Continue, ⌘/⌃+Enter in free text): focus was in the card, and the
	// last input was a key.
	let rows: AskRows | undefined
	let root: HTMLElement | undefined
	let byKeyboard = false
	let restoreFocus = false
	const markFocusRestore = () => {
		const inCard = !!root && root.contains(document.activeElement)
		if (rows?.keyboardFocused || (byKeyboard && inCard)) restoreFocus = true
	}
	const takeFocusRestore = () => {
		const restore = restoreFocus
		restoreFocus = false
		return restore
	}
	let field: HTMLTextAreaElement | undefined

	// --- answer actions -----------------------------------------------------
	const goNext = (snapshot: AskUserAnswers) => {
		if (safeIndex() >= total() - 1) props.onComplete?.(snapshot)
		else {
			markFocusRestore()
			setIndex(safeIndex() + 1)
		}
	}
	const select = (optionId: string) => {
		if (!question()) return
		const id = qId()
		goNext(writeAnswers((previous) => chooseOption(previous, id, optionId)))
	}
	const toggle = (optionId: string) => {
		if (!question()) return
		const id = qId()
		writeAnswers((previous) => toggleOption(previous, id, optionId))
	}
	const choose = (optionId: string) =>
		isMulti() ? toggle(optionId) : select(optionId)
	const chooseAt = (at: number) => {
		if (at === otherIndex()) return field?.focus()
		const option = options()[at]
		if (option) choose(optionKey(option, at))
	}
	const changeOther = (text: string) => {
		if (!question()) return
		// Editing clears a standing validation message: the user is fixing it.
		setFreeTextError(null)
		const id = qId()
		writeAnswers((previous) => writeOtherText(previous, id, text))
	}
	const submitOther = () => {
		const q = question()
		if (!q) return
		const id = qId()
		const text = (latest[id]?.otherText ?? '').trim()
		if (!text) return
		if (q.freeText && q.freeTextValidate) {
			const message = q.freeTextValidate(text)
			if (message) {
				setFreeTextError(message)
				return
			}
		}
		setFreeTextError(null)
		goNext(writeAnswers((previous) => writeOtherText(previous, id, text)))
	}
	const skip = () => {
		if (!question()) return
		const id = qId()
		const snapshot = writeAnswers((previous) => markSkipped(previous, id))
		props.onSkip?.(id, safeIndex())
		goNext(snapshot)
	}
	// Continue commits what is selected; an earlier Skip of this question goes.
	const continueMulti = () => {
		const id = qId()
		const committed = markAnswered(latest, id)
		goNext(committed === latest ? latest : writeAnswers(() => committed))
	}
	const back = () => {
		if (safeIndex() > 0) {
			markFocusRestore()
			setIndex(safeIndex() - 1)
		}
	}

	// --- markup -------------------------------------------------------------
	const cardAttrs = () =>
		stylex.attrs(props.size && sizes[props.size], s.card, props.styles)
	const card = motion((element: HTMLElement) => {
		root = element
		const keyed = () => {
			byKeyboard = true
		}
		const pointed = () => {
			byKeyboard = false
		}
		element.addEventListener('keydown', keyed, true)
		element.addEventListener('pointerdown', pointed, true)
		const detach = attachAskCard(element, {
			onDigit(at) {
				if (!question()) return false
				if (at >= 0 && at < options().length) {
					choose(optionKey(options()[at]!, at))
					return true
				}
				if (at === options().length && allowOther()) {
					field?.focus()
					return true
				}
				return false
			},
			commit() {
				// ⌘/⌃+Enter commits multi-select and free text alike.
				if (!(isMulti() || isFreeText())) return false
				if (isFreeText()) {
					if (hasText()) submitOther()
				} else if (selectedIds().length > 0 || hasText()) continueMulti()
				return true
			},
		})
		return () => {
			element.removeEventListener('keydown', keyed, true)
			element.removeEventListener('pointerdown', pointed, true)
			detach()
			if (root === element) root = undefined
		}
	})
	const region = motion((element: HTMLElement) =>
		attachHeightMorph(element, element.firstElementChild as HTMLElement),
	)
	// Members, not same-scope arrows: StyleX inlines the latter at build time.
	const view = {
		get multiline() {
			return isFreeTextMultiline()
		},
		get filled() {
			return otherText().length > 0
		},
		get footer() {
			return showFooter()
		},
	}
	const titleId = () => `${id}-${qId()}-title`

	const renderRows = () => {
		const [focused, setFocused] = createSignal<number | null>(null)
		const [active, setActive] = createSignal<number | null>(null)
		const [otherMultiline, setOtherMultiline] = createSignal(false)
		const indices = createMemo(() => {
			const picked = new Set<number>()
			options().forEach((option, at) => {
				if (selectedIds().includes(optionKey(option, at))) picked.add(at)
			})
			// The other row joins the merged block once it has text.
			if (allowOther() && otherText().length > 0) picked.add(otherIndex())
			return [...picked]
		})
		let controller: AskRows | undefined
		const container = motion((element: HTMLElement) => {
			controller = attachAskRows(element, {
				...layers,
				onActiveChange: setActive,
				onFocusChange: setFocused,
				otherIndex,
				rowCount,
				single: () => !isMulti(),
				choose: chooseAt,
				canBack: showBack,
				back,
				canSkip: () => isSkippable() && total() > 1,
				skip,
				restoreFocus: takeFocusRestore,
			})
			rows = controller
			controller.setSelection(indices())
			return () => {
				if (rows === controller) rows = undefined
				controller?.destroy()
				controller = undefined
			}
		})
		createEffect(indices, (next) => {
			controller?.setSelection(next)
		})
		// The "type here" hint while the other field is focused and still empty.
		createEffect(
			() =>
				focused() === otherIndex() && otherText().length === 0
					? otherIndex()
					: null,
			(next) => {
				controller?.setHint(next)
			},
		)

		const optionRows = (host: 'radio' | 'checkbox') => (
			<For each={options()}>
				{(option, at) => {
					const optionId = () => optionKey(option, at())
					const picked = () => selectedIds().includes(optionId())
					const row = () =>
						rowAttrs({
							stacked: stacked(),
							topAlign: stacked(),
							chipPosition: chipPosition(),
							isMulti: isMulti(),
						})
					const content = () => (
						<RowContent
							selected={picked()}
							isMulti={isMulti()}
							showArrow={!isMulti() && active() === at()}
							stacked={stacked()}
							topAlign={stacked()}
							chipPosition={chipPosition()}
							chip={at() + 1}
						>
							<Show
								when={stacked()}
								fallback={
									<span>
										<OptionTitle title={option.title} selected={picked()} />
										<Show when={option.description}>
											{' '}
											<span {...stylex.attrs(s.description)}>
												{option.description}
											</span>
										</Show>
									</span>
								}
							>
								<OptionTitle title={option.title} selected={picked()} />
								<Show when={option.description}>
									<span {...stylex.attrs(s.descriptionStacked)}>
										{option.description}
									</span>
								</Show>
							</Show>
						</RowContent>
					)
					return host === 'radio' ? (
						<Radio
							value={optionId()}
							data-fluid-hover-index={at()}
							// The row answers even when it is already the checked one
							// (back, then the same answer again): the press is ours.
							onClick={(event) => {
								event.preventDefault()
								select(optionId())
							}}
							{...row()}
						>
							{content()}
						</Radio>
					) : (
						<Checkbox
							value={optionId()}
							data-fluid-hover-index={at()}
							{...row()}
						>
							{content()}
						</Checkbox>
					)
				}}
			</For>
		)

		const otherRow = () => (
			<Show when={allowOther()}>
				<div
					data-fluid-hover-index={otherIndex()}
					onClick={() => field?.focus()}
					{...rowAttrs({
						stacked: false,
						// Top-aligned only once the field really wraps, so one line stays
						// centered like the option rows.
						topAlign: otherMultiline(),
						chipPosition: chipPosition(),
						isMulti: isMulti(),
					})}
				>
					<RowContent
						selected={view.filled}
						isMulti={isMulti()}
						showArrow={
							!isMulti() &&
							(focused() === otherIndex() || active() === otherIndex()) &&
							hasText()
						}
						onArrowClick={!isMulti() && hasText() ? submitOther : undefined}
						topAlign={otherMultiline()}
						chipPosition={chipPosition()}
						chip={otherIndex() + 1}
						field
					>
						<span {...stylex.attrs(s.gridFull)}>
							<Textarea
								ref={motion((element: HTMLTextAreaElement) => {
									field = element
									const release = attachMultiline(element, setOtherMultiline)
									return () => {
										release()
										if (field === element) field = undefined
									}
								})}
								rows={1}
								autoResize
								value={otherText()}
								onValueChange={changeOther}
								placeholder={otherPlaceholder()}
								aria-label={otherLabel()}
								// Plain Enter submits, Shift+Enter adds a newline; multi-select
								// leaves Enter to the field (its Continue is ⌘/⌃+Enter).
								submitShortcut={isMulti() ? undefined : 'enter'}
								onSubmit={isMulti() ? undefined : () => submitOther()}
								onClick={(event) => event.stopPropagation()}
								{...stylex.attrs(s.field, s.fieldCell)}
							/>
						</span>
					</RowContent>
				</div>
			</Show>
		)

		return (
			<Show
				when={isMulti()}
				fallback={
					<RadioGroup
						ref={container}
						value={selectedIds()[0] ?? null}
						// Every change is ours (the row's press, Enter, a digit); the
						// group's own arrow selection would move the flow on.
						onValueChange={(_, details) => details.cancel()}
						aria-labelledby={titleId()}
						{...stylex.attrs(s.rows)}
					>
						{optionRows('radio')}
						{otherRow()}
					</RadioGroup>
				}
			>
				<CheckboxGroup
					ref={container}
					value={selectedIds()}
					// The group's next value is computed from the value it shows,
					// which lags behind a parent that answers late: apply what was
					// toggled onto the newest answers instead.
					onValueChange={(next) => {
						const shown = selectedIds()
						for (const optionId of [
							...next.filter((value) => !shown.includes(value)),
							...shown.filter((value) => !next.includes(value)),
						])
							toggle(optionId)
					}}
					aria-labelledby={titleId()}
					{...stylex.attrs(s.rows)}
				>
					{optionRows('checkbox')}
					{otherRow()}
				</CheckboxGroup>
			</Show>
		)
	}

	const renderFreeText = () => (
		<div
			onClick={() => field?.focus()}
			{...stylex.attrs(
				s.box,
				view.multiline ? s.boxMultiline : s.boxSingle,
				view.filled ? s.boxFilled : s.boxEmpty,
			)}
		>
			<Textarea
				ref={motion((element: HTMLTextAreaElement) => {
					field = element
					// The caret drops in as the question appears after a step,
					// without scrolling.
					if (takeFocusRestore() || stepped)
						element.focus({ preventScroll: true })
					return () => {
						if (field === element) field = undefined
					}
				})}
				rows={1}
				autoResize
				value={otherText()}
				onValueChange={changeOther}
				placeholder={question()?.freeTextPlaceholder ?? 'Type your answer…'}
				aria-labelledby={titleId()}
				// Multi-line: Enter is a newline and ⌘/⌃+Enter submits. Single-line:
				// Enter submits.
				submitShortcut={view.multiline ? 'mod+enter' : 'enter'}
				onSubmit={() => submitOther()}
				{...stylex.attrs(s.field)}
			/>
		</div>
	)

	const empty = () =>
		stylex.attrs(props.size && sizes[props.size], s.card, s.empty, props.styles)
	return (
		<Show
			when={question()}
			fallback={
				<div {...rest} {...empty()} class={[empty().class, props.class]}>
					<p {...stylex.attrs(s.emptyText)}>No questions.</p>
				</div>
			}
		>
			<div
				data-slot="ask-user-questions"
				{...rest}
				ref={card}
				{...cardAttrs()}
				class={[cardAttrs().class, props.class]}
			>
				<div {...stylex.attrs(s.header)}>
					<span>
						Question {safeIndex() + 1} of {total()}
					</span>
				</div>
				{/* One Field spans the free text and the footer's message, so the
				    message's id lands in the textarea's aria-describedby and
				    `invalid` drives its aria-invalid. */}
				<Field
					invalid={freeTextError() !== null}
					{...stylex.attrs(s.fieldScope)}
				>
					<div ref={region} {...stylex.attrs(s.region)}>
						<div
							{...stylex.attrs(
								s.content,
								view.footer ? s.contentFooter : s.contentBare,
							)}
						>
							<For each={[qId()]}>
								{() => (
									<div {...stylex.attrs(s.stack)}>
										<h3 id={titleId()} {...stylex.attrs(s.title)}>
											{question()?.title}
										</h3>
										<Switch>
											<Match when={isFreeText()}>{renderFreeText()}</Match>
											<Match when={true}>{renderRows()}</Match>
										</Switch>
									</div>
								)}
							</For>
						</div>
					</div>
					<Show when={showFooter()}>
						<div {...stylex.attrs(s.footer)}>
							<div {...stylex.attrs(s.footerRow)}>
								<div
									ref={motion((element: HTMLElement) =>
										attachPop(element, footerPop),
									)}
									{...stylex.attrs(s.cluster, s.clusterStart)}
								>
									<Show when={showBack()}>
										<div data-fluid-chip="back">
											<Button
												label="Back"
												leadingIcon={ArrowLeftKey}
												variant="ghost"
												size="compact"
												onClick={back}
												styles={s.leadingKeyPad}
											/>
										</div>
									</Show>
									<Show when={freeTextError()}>
										{(message) => (
											<FieldError
												match
												role="alert"
												ref={motion(attachAskNotice)}
												{...stylex.attrs(s.error)}
											>
												{message()}
											</FieldError>
										)}
									</Show>
								</div>
								<div
									ref={motion((element: HTMLElement) =>
										attachPop(element, footerPop),
									)}
									{...stylex.attrs(s.cluster)}
								>
									<Show when={showSkip()}>
										<div data-fluid-chip="skip">
											<Button
												label={props.skipLabel ?? 'Skip'}
												trailingIcon={ArrowRightKey}
												variant="ghost"
												size="compact"
												onClick={skip}
												styles={s.trailingKeyPad}
											/>
										</div>
									</Show>
									<Show when={showSubmit()}>
										<div data-fluid-chip="continue">
											<ButtonPrimitive
												onClick={() =>
													isFreeText() ? submitOther() : continueMulti()
												}
												disabled={
													isFreeText()
														? !hasText()
														: selectedIds().length === 0 && !hasText()
												}
												{...continueButton.root(s.trailingKeyPad)}
											>
												<span {...stylex.attrs(s.continueLabel)}>
													<span {...continueButton.label()}>
														{question()?.nextLabel ??
															(safeIndex() >= total() - 1
																? 'Finish'
																: 'Continue')}
													</span>
													<span {...stylex.attrs(s.keySlot)}>
														<KeyCaps
															keys="mod+enter"
															aria-hidden="true"
															capStyles={continueCaps}
														/>
													</span>
												</span>
											</ButtonPrimitive>
										</div>
									</Show>
								</div>
							</div>
						</div>
					</Show>
				</Field>
			</div>
		</Show>
	)
}

function OptionTitle(props: { title: string; selected: boolean }) {
	// An invisible semibold copy reserves the width, so the weight change on
	// selection never reflows the line.
	return (
		<span {...stylex.attrs(s.grid)}>
			<span aria-hidden="true" {...stylex.attrs(s.stackCell, s.ghost)}>
				{props.title}
			</span>
			<span
				{...stylex.attrs(
					s.stackCell,
					s.optionTitle,
					props.selected && s.optionTitleOn,
				)}
			>
				{props.title}
			</span>
		</span>
	)
}

type RowLayout = {
	stacked: boolean
	topAlign: boolean
	chipPosition: 'left' | 'right'
	isMulti: boolean
}

/** The row element's look: an option's Radio / Checkbox, or the Other row. */
const rowAttrs = (layout: RowLayout) =>
	stylex.attrs(
		s.row,
		layout.stacked ? s.rowStacked : s.rowInline,
		layout.topAlign ? s.rowTop : s.rowCenter,
		layout.chipPosition === 'left' ? s.rowChipLeft : s.rowChipRight,
		layout.chipPosition === 'left' && layout.isMulti && s.rowChipLeftMulti,
	)

type RowContentProps = {
	selected: boolean
	isMulti: boolean
	stacked?: boolean
	topAlign: boolean
	chipPosition: 'left' | 'right'
	chip: number
	showArrow: boolean
	onArrowClick?: () => void
	/** The free-text row: its arrow steps down with the size ladder. */
	field?: boolean
	children?: JSX.Element
}

/** A row's inside: the numbered chip, the body and the submit arrow. */
function RowContent(props: RowContentProps) {
	const left = () => props.chipPosition === 'left'
	// The arrow pops in over the chip (chip on the right) or in its own slot on
	// the right edge (chip on the left, single-select).
	const arrow = () => (
		<Show when={props.showArrow}>
			<span
				data-fluid-chip="arrow"
				aria-hidden={props.onArrowClick ? undefined : 'true'}
				role={props.onArrowClick ? 'button' : undefined}
				aria-label={props.onArrowClick ? 'Submit' : undefined}
				onClick={(event) => {
					if (!props.onArrowClick) return
					event.stopPropagation()
					props.onArrowClick()
				}}
				{...stylex.attrs(s.arrow, props.onArrowClick && s.arrowClickable)}
			>
				<IconArrowRight
					size={14}
					strokeWidth={2}
					{...stylex.attrs(props.field ? s.arrowIconField : s.arrowIcon)}
				/>
			</span>
		</Show>
	)
	const pop = () =>
		motion((element: HTMLElement) => attachPop(element, arrowPop))
	const chipSlot = () => (
		<span
			ref={pop()}
			{...stylex.attrs(
				s.slot,
				props.topAlign && (props.stacked ? s.slotUpStacked : s.slotUpInline),
			)}
		>
			<span
				aria-hidden="true"
				{...stylex.attrs(
					s.chip,
					props.isMulti && s.chipBox,
					props.isMulti
						? props.selected
							? s.chipBoxOn
							: s.chipBoxOff
						: props.selected && s.chipFilled,
					props.selected && s.chipBold,
					props.chipPosition !== 'left' && props.showArrow && s.chipHidden,
				)}
			>
				{props.chip}
			</span>
			<Show when={!left()}>{arrow()}</Show>
		</span>
	)
	const rightSlot = () => (
		<Show when={left() && !props.isMulti}>
			<span
				ref={pop()}
				{...stylex.attrs(
					s.slot,
					s.slotArrow,
					props.topAlign && (props.stacked ? s.slotUpStacked : s.slotUpInline),
				)}
			>
				{arrow()}
			</span>
		</Show>
	)
	return (
		<>
			<Show when={left()}>{chipSlot()}</Show>
			<span
				{...stylex.attrs(s.body, props.stacked ? s.bodyStacked : s.bodyInline)}
			>
				{props.children}
			</span>
			<Show when={left()} fallback={chipSlot()}>
				{rightSlot()}
			</Show>
		</>
	)
}
