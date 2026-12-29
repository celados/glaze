import source0 from '~/patterns/agents/ask-user-questions.tsx?pattern'

import type { DocPageData } from '../../types'

import ChipOnLeft from './examples/chip-on-left'
import chipOnLeft from './examples/chip-on-left.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import FreeText from './examples/free-text'
import FreeTextValidation from './examples/free-text-validation'
import freeTextValidation from './examples/free-text-validation.tsx?code'
import freeText from './examples/free-text.tsx?code'
import MultiSelect from './examples/multi-select'
import multiSelect from './examples/multi-select.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import Skippable from './examples/skippable'
import skippable from './examples/skippable.tsx?code'
import StackedLayout from './examples/stacked-layout'
import stackedLayout from './examples/stacked-layout.tsx?code'
import WithOther from './examples/with-other'
import withOther from './examples/with-other.tsx?code'
import { playground } from './playground'

// FF's ReplayableExample: every flow sits at the bottom of a 560px stage so
// the footer stays put as questions change height, and Replay restarts it.
const stage = {
	padding: 'responsive',
	minHeight: 560,
	align: 'bottom',
} as const

const page: DocPageData = {
	intro: `A pattern, not a library component: it composes several widgets (UI SDK's RadioGroup, CheckboxGroup, Field, Textarea and Button) with the app's own step state, and its variants are per-app choices that would grow into an ever-larger options object, so you copy it and change it. Rows are radios or checkboxes, 1–9 pick a row, ↑/↓ move between rows, ←/→ go back or skip, and ⌘/⌃+Enter commits.`,
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Multiple questions',
			text: 'Picking an option answers the question and moves to the next; Back returns with the answer still selected.',
			example: { Component: Multiple, code: multiple, replay: true, stage },
		},
		{
			title: 'Multi-select',
			text: '`multiSelect` turns the rows into checkboxes; Continue (or ⌘/⌃+Enter) commits the set.',
			example: {
				Component: MultiSelect,
				code: multiSelect,
				replay: true,
				stage,
			},
		},
		{
			title: 'With other',
			text: '`allowOther` adds a free-text row after the options. In single-select, Enter in it submits; Shift+Enter adds a line.',
			example: { Component: WithOther, code: withOther, replay: true, stage },
		},
		{
			title: 'Free text',
			text: '`freeText` replaces the rows with one field that takes focus; the answer comes back in `otherText`.',
			example: { Component: FreeText, code: freeText, replay: true, stage },
		},
		{
			title: 'Free text validation',
			text: '`freeTextValidate` returns a message to block the submit; it shows in the footer and clears as soon as the field is edited.',
			example: {
				Component: FreeTextValidation,
				code: freeTextValidation,
				replay: true,
				stage,
			},
		},
		{
			title: 'Skippable',
			text: 'Skip is on by default; `skippable: false` hides it, and → no longer skips. `onSkip` reports the question.',
			example: { Component: Skippable, code: skippable, replay: true, stage },
		},
		{
			title: 'Chip on left',
			text: '`chipPosition: "left"` puts the number before the title; the submit arrow still appears on the right edge.',
			example: { Component: ChipOnLeft, code: chipOnLeft, replay: true, stage },
		},
		{
			title: 'Stacked layout',
			text: '`layout: "stacked"` puts the description on its own line, for descriptions long enough to wrap.',
			example: {
				Component: StackedLayout,
				code: stackedLayout,
				replay: true,
				stage,
			},
		},
		{
			title: 'Controlled',
			text: '`currentIndex` and `answers` can be held by the parent. A parent that echoes `onAnswersChange` late never rolls the card back over newer answers.',
			example: {
				Component: Controlled,
				code: controlled,
				replay: true,
				stage,
			},
		},
	],
	design: `- One hover fill slides between rows, the selected fill sits under it, and keyboard focus draws a ring; the Other row takes no ring, its field shows the caret instead.
- The card's height follows each question on a slow spring, so stepping between short and tall questions never jumps.
- Footer buttons and the submit arrow pop in and out; a leaving button stays in place as an inert snapshot until its exit finishes.
- The arrows on Back and Skip and the ⌘↵ chip are desktop-only: under 640px they drop out and the buttons get their symmetric padding back.`,
	api: [
		{
			name: 'AskUserQuestions',
			description:
				'The card forwards native attributes and handlers (`id`, `data-*`, `aria-*`, `style`) to its root.',
			props: [
				{
					name: 'questions',
					type: 'AskUserQuestion[]',
					description:
						'Ordered list of questions to ask. 2–5 options per question is recommended.',
				},
				{
					name: 'currentIndex',
					type: 'number',
					description: 'Controlled index of the active question.',
				},
				{
					name: 'defaultCurrentIndex',
					type: 'number',
					default: '0',
					description: 'Initial question index (uncontrolled mode).',
				},
				{
					name: 'onCurrentIndexChange',
					type: '(index: number) => void',
					description: 'Called when the active question changes.',
				},
				{
					name: 'answers',
					type: 'Record<string, AskUserAnswer>',
					description: 'Controlled answers map keyed by question id.',
				},
				{
					name: 'defaultAnswers',
					type: 'Record<string, AskUserAnswer>',
					description: 'Initial answers (uncontrolled mode).',
				},
				{
					name: 'onAnswersChange',
					type: '(answers: Record<string, AskUserAnswer>) => void',
					description:
						'Called whenever any answer changes. A late echo of an older value never overwrites a newer answer.',
				},
				{
					name: 'onComplete',
					type: '(answers: Record<string, AskUserAnswer>) => void',
					description:
						'Called after the last question is answered or submitted.',
				},
				{
					name: 'onSkip',
					type: '(questionId: string, index: number) => void',
					description: 'Called when the user skips a question.',
				},
				{
					name: 'skipLabel',
					type: 'string',
					default: "'Skip'",
					description: 'Label of the Skip button.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the flow to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleXStyles',
					description: 'StyleX overrides on the card, composed last.',
				},
			],
		},
		{
			name: 'AskUserQuestion',
			props: [
				{
					name: 'id',
					type: 'string',
					description:
						'Stable identifier used to key the answer. Falls back to position.',
				},
				{
					name: 'title',
					type: 'string',
					description: 'Question text shown above the options.',
				},
				{
					name: 'options',
					type: 'AskUserOption[]',
					description:
						'2–5 options to choose from. Omit for freeText questions.',
				},
				{
					name: 'multiSelect',
					type: 'boolean',
					default: 'false',
					description:
						'Allow several options; Continue at the bottom commits them.',
				},
				{
					name: 'allowOther',
					type: 'boolean',
					default: 'false',
					description:
						'An always-visible free-text row after the options. Enter submits (single-select); Shift+Enter inserts a newline.',
				},
				{
					name: 'otherPlaceholder',
					type: 'string',
					default: "'Describe in your own words…'",
					description: 'Placeholder of the Other field.',
				},
				{
					name: 'skippable',
					type: 'boolean',
					default: 'true',
					description:
						'Show the Skip button; `false` also stops → from skipping.',
				},
				{
					name: 'nextLabel',
					type: 'string',
					description:
						"Label of the bottom button (multi-select and free text). Defaults to 'Continue', or 'Finish' on the last question.",
				},
				{
					name: 'layout',
					type: "'inline' | 'stacked'",
					default: "'inline'",
					description:
						"Row layout. 'stacked' places the description on its own line under the title, for descriptions long enough to wrap.",
				},
				{
					name: 'chipPosition',
					type: "'left' | 'right'",
					default: "'right'",
					description:
						"Which side of the row the numbered chip sits on. With 'left', the single-select submit arrow still appears on the row's right edge.",
				},
				{
					name: 'freeText',
					type: 'boolean',
					default: 'false',
					description:
						'One multi-line field as the only answer, no option rows. It takes focus; ⌘/⌃+Enter or the bottom button commits, and the answer is returned in `otherText`. `options` is ignored.',
				},
				{
					name: 'freeTextPlaceholder',
					type: 'string',
					default: "'Type your answer…'",
					description: 'Placeholder of the freeText field.',
				},
				{
					name: 'freeTextMultiline',
					type: 'boolean',
					default: 'true',
					description:
						'Whether the freeText field starts at multi-line height. `false` is one row tall and plain Enter submits; the field still grows with longer content.',
				},
				{
					name: 'freeTextValidate',
					type: '(value: string) => string | null | undefined',
					description:
						'Checks the freeText value on submit. Return a message to block submission and show it in the footer; return `null` to allow. The message clears as the user edits.',
				},
			],
		},
		{
			name: 'AskUserOption',
			props: [
				{
					name: 'id',
					type: 'string',
					description:
						'Stable identifier returned in the answer. Falls back to position.',
				},
				{
					name: 'title',
					type: 'string',
					description: 'Leading label of the option.',
				},
				{
					name: 'description',
					type: 'string',
					description: 'Secondary muted text after the title.',
				},
			],
		},
		{
			name: 'AskUserAnswer',
			props: [
				{
					name: 'questionId',
					type: 'string',
					description: 'Id of the question this answer belongs to.',
				},
				{
					name: 'selectedIds',
					type: 'string[]',
					description:
						'Selected option ids. Length 0–1 in single-select, 0–N in multi-select.',
				},
				{
					name: 'otherText',
					type: 'string',
					description:
						'Free-form text from the Other row or a freeText question, if any.',
				},
				{
					name: 'skipped',
					type: 'boolean',
					description: 'True when the user skipped the question.',
				},
			],
		},
	],
	source: source0,
}

export default page
