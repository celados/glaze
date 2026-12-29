// The framework-free half of AskUserQuestions (FF registry/default/
// ask-user-questions.tsx): the public data types, and the answer transitions as
// pure functions over the answers record.

export type AskUserOption = {
	id?: string
	title: string
	description?: string
}

export type AskUserQuestion = {
	id?: string
	title: string
	/**
	 * Options to choose from. Optional only because a `freeText` question has
	 * none; every other mode requires at least one.
	 */
	options?: AskUserOption[]
	/** Checkboxes instead of radios: several answers, committed with Continue. */
	multiSelect?: boolean
	/** A free-text row after the options ("Something else"). */
	allowOther?: boolean
	otherPlaceholder?: string
	/** `false` hides Skip (and → no longer skips). Default `true`. */
	skippable?: boolean
	/** The bottom button's label (multi-select and free text). */
	nextLabel?: string
	/**
	 * Layout of each option row. `inline` (default): title and description on one
	 * line. `stacked`: title above, description below, for descriptions long
	 * enough to wrap.
	 */
	layout?: 'inline' | 'stacked'
	/**
	 * Which side of the row the numbered chip sits on. `right` (default): on the
	 * right, where the single-select submit arrow overlays it on hover and focus.
	 * `left`: before the body; the arrow still appears on the right edge.
	 */
	chipPosition?: 'left' | 'right'
	/**
	 * One multi-line textarea as the only answer, no option rows, for open-ended
	 * prompts. It takes focus when the question appears; ⌘/⌃+Enter (or the bottom
	 * button) commits, and the answer comes back in `otherText`. `options` is
	 * ignored when this is set. Distinct from `allowOther`, which appends a
	 * free-text row alongside the options.
	 */
	freeText?: boolean
	/** Placeholder of the `freeText` textarea. */
	freeTextPlaceholder?: string
	/**
	 * Whether the `freeText` field starts at multi-line height (default `true`).
	 * `false` is one row tall and plain Enter submits instead of adding a
	 * newline; either way the field grows as longer content wraps.
	 */
	freeTextMultiline?: boolean
	/**
	 * Checks the `freeText` value when the user tries to submit. Return a message
	 * to block submission and show it in the footer; return `null` or `undefined`
	 * to allow it. The message clears as soon as the user edits the field.
	 */
	freeTextValidate?: (value: string) => string | null | undefined
}

export type AskUserAnswer = {
	questionId: string
	selectedIds: string[]
	otherText?: string
	skipped?: boolean
}

export type AskUserAnswers = Record<string, AskUserAnswer>

export const questionKey = (question: AskUserQuestion, index: number) =>
	question.id ?? `q-${index}`

export const optionKey = (option: AskUserOption, index: number) =>
	option.id ?? `o-${index}`

/** Records a single-select choice; any `otherText` already typed is kept. */
export function chooseOption(
	answers: AskUserAnswers,
	questionId: string,
	optionId: string,
): AskUserAnswers {
	return {
		...answers,
		[questionId]: {
			questionId,
			selectedIds: [optionId],
			otherText: answers[questionId]?.otherText || undefined,
			skipped: false,
		},
	}
}

/** Adds the option to a multi-select answer, or removes it if it is there. */
export function toggleOption(
	answers: AskUserAnswers,
	questionId: string,
	optionId: string,
): AskUserAnswers {
	const existing = answers[questionId]
	const set = new Set(existing?.selectedIds ?? [])
	if (set.has(optionId)) set.delete(optionId)
	else set.add(optionId)
	return writeSelection(answers, questionId, Array.from(set))
}

/** The multi-select answer as a whole (a checkbox group's value). */
export function writeSelection(
	answers: AskUserAnswers,
	questionId: string,
	selectedIds: string[],
): AskUserAnswers {
	return {
		...answers,
		[questionId]: {
			questionId,
			selectedIds,
			otherText: answers[questionId]?.otherText,
			skipped: false,
		},
	}
}

/** The `otherText` (or free text) as typed; the selection is kept. */
export function writeOtherText(
	answers: AskUserAnswers,
	questionId: string,
	text: string,
): AskUserAnswers {
	return {
		...answers,
		[questionId]: {
			questionId,
			selectedIds: answers[questionId]?.selectedIds ?? [],
			otherText: text,
			skipped: false,
		},
	}
}

/**
 * Commits the question as answered (Continue): what is selected and typed
 * stays, and an earlier Skip no longer stands.
 */
export function markAnswered(
	answers: AskUserAnswers,
	questionId: string,
): AskUserAnswers {
	const existing = answers[questionId]
	if (existing && !existing.skipped) return answers
	return {
		...answers,
		[questionId]: {
			questionId,
			selectedIds: existing?.selectedIds ?? [],
			otherText: existing?.otherText,
			skipped: false,
		},
	}
}

export function markSkipped(
	answers: AskUserAnswers,
	questionId: string,
): AskUserAnswers {
	return {
		...answers,
		[questionId]: {
			questionId,
			selectedIds: answers[questionId]?.selectedIds ?? [],
			otherText: answers[questionId]?.otherText,
			skipped: true,
		},
	}
}

/**
 * True on macOS (⌘ is the modifier), false elsewhere and where there is no
 * `navigator`.
 */
export function isMacPlatform() {
	if (typeof navigator === 'undefined') return false
	const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
	return /mac/i.test(nav.userAgentData?.platform || nav.platform || '')
}
