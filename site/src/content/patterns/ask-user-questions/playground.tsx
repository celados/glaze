import { For } from 'solid-js'

import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

import type { Playground, PlaygroundValues } from '../../types'

// FF's AskUserQuestions playground (lib/docs/playgrounds/ask-user-questions.tsx,
// data from lib/preset/ask-user-questions-options.ts): the controls rebuild a
// real flow, remounting it so it restarts from question 1.

const OPTION_QUESTIONS = [
	{
		id: 'role',
		title: 'How do you plan to use Fluid Functionalism?',
		options: [
			{
				id: 'design',
				title: 'Designer',
				short: 'Prototyping flows and pages',
				long: 'Prototyping flows and pages fast, then handing the patterns to the team.',
			},
			{
				id: 'eng',
				title: 'Engineer',
				short: 'Shipping production UI',
				long: 'Shipping production UI with springs and tokens instead of hand-rolled CSS.',
			},
			{
				id: 'pm',
				title: 'PM',
				short: 'Aligning the team on patterns',
				long: 'Aligning the team on one set of interaction patterns everyone can point to.',
			},
			{
				id: 'founder',
				title: 'Founder',
				short: 'Bootstrapping a product',
				long: 'Bootstrapping a product that needs to look credible from day one.',
			},
		],
	},
	{
		id: 'drew',
		title: 'What drew you to Fluid Functionalism?',
		options: [
			{
				id: 'motion',
				title: 'Motion',
				short: 'Springs that feel alive',
				long: 'Spring-driven motion that feels alive instead of scripted.',
			},
			{
				id: 'craft',
				title: 'Craft',
				short: 'Pixel-level polish',
				long: 'Pixel-level polish across typography, spacing, and focus states.',
			},
			{
				id: 'tokens',
				title: 'Tokens',
				short: 'Shape and elevation systems',
				long: 'Shape and elevation systems that compose beyond single components.',
			},
		],
	},
	{
		id: 'recommend',
		title: 'Would you recommend Fluid Functionalism to a teammate?',
		options: [
			{
				id: 'yes',
				title: 'Yes',
				short: 'Already have',
				long: 'Already have — it sets the bar for polished Solid surfaces.',
			},
			{
				id: 'soon',
				title: 'Soon',
				short: 'Once it covers more ground',
				long: 'Once it covers more ground — a few primitives are still missing.',
			},
			{
				id: 'unsure',
				title: 'Not sure yet',
				short: 'Still evaluating',
				long: 'Still evaluating — one real flow will settle it.',
			},
		],
	},
] as const

const FREE_TEXT_QUESTIONS = [
	{
		id: 'name',
		title: 'What should we call your workspace?',
		placeholder: 'e.g. Acme Design',
	},
	{
		id: 'goal',
		title: "Describe what you're hoping to build.",
		placeholder: 'A sentence or two is plenty…',
	},
	{
		id: 'feedback',
		title: "Anything else you'd like us to know?",
		placeholder: 'Type your answer…',
	},
] as const

const OTHER_PLACEHOLDER = 'Something else?'

type Config = {
	freeText: boolean
	stacked: boolean
	chipLeft: boolean
	multiSelect: boolean
	allowOther: boolean
	multiline: boolean
	count: number
	skippable: boolean
}

const config = (values: PlaygroundValues): Config => ({
	freeText: values.type === 'freeText',
	stacked: values.layout === 'stacked',
	chipLeft: values.chip === 'left',
	multiSelect: values.multiSelect === true,
	allowOther: values.allowOther === true,
	multiline: values.multiline === true,
	count: Number(values.count),
	skippable: values.skippable === true,
})

function buildQuestions(o: Config): AskUserQuestion[] {
	if (o.freeText)
		return FREE_TEXT_QUESTIONS.slice(0, o.count).map((q) => ({
			id: q.id,
			title: q.title,
			freeText: true,
			freeTextMultiline: o.multiline ? undefined : false,
			freeTextPlaceholder: q.placeholder,
			skippable: o.skippable ? undefined : false,
		}))
	return OPTION_QUESTIONS.slice(0, o.count).map((q) => ({
		id: q.id,
		title: q.title,
		layout: o.stacked ? 'stacked' : undefined,
		chipPosition: o.chipLeft ? 'left' : undefined,
		multiSelect: o.multiSelect || undefined,
		allowOther: o.allowOther || undefined,
		otherPlaceholder: o.allowOther ? OTHER_PLACEHOLDER : undefined,
		skippable: o.skippable ? undefined : false,
		options: q.options.map((option) => ({
			id: option.id,
			title: option.title,
			description: o.stacked ? option.long : option.short,
		})),
	}))
}

function AskUserQuestionsPlayground(props: { values: PlaygroundValues }) {
	// A half-answered flow against swapped questions would be incoherent, so
	// any change remounts it (FF's `key={flowKey}`): the row is keyed by the
	// configuration it was built from.
	const flowKey = () => JSON.stringify(config(props.values))
	return (
		<For each={[flowKey()]}>
			{(key) => (
				<AskUserQuestions
					questions={buildQuestions(JSON.parse(key) as Config)}
				/>
			)}
		</For>
	)
}

/** The questions literal and the call, as FF's `auqQuestionLines` writes them. */
function code(values: PlaygroundValues) {
	const o = config(values)
	const l: string[] = [
		"import { AskUserQuestions } from '~/patterns/agents/ask-user-questions'",
		'',
		'const questions = [',
	]
	if (o.freeText) {
		for (const q of FREE_TEXT_QUESTIONS.slice(0, o.count)) {
			l.push('\t{')
			l.push(`\t\tid: ${JSON.stringify(q.id)},`)
			l.push(`\t\ttitle: ${JSON.stringify(q.title)},`)
			l.push('\t\tfreeText: true,')
			if (!o.multiline)
				l.push('\t\tfreeTextMultiline: false, // single-line; Enter submits')
			l.push(`\t\tfreeTextPlaceholder: ${JSON.stringify(q.placeholder)},`)
			if (!o.skippable) l.push('\t\tskippable: false,')
			l.push('\t},')
		}
	} else {
		for (const q of OPTION_QUESTIONS.slice(0, o.count)) {
			l.push('\t{')
			l.push(`\t\tid: ${JSON.stringify(q.id)},`)
			l.push(`\t\ttitle: ${JSON.stringify(q.title)},`)
			if (o.stacked) l.push("\t\tlayout: 'stacked',")
			if (o.chipLeft) l.push("\t\tchipPosition: 'left',")
			if (o.multiSelect) l.push('\t\tmultiSelect: true,')
			if (o.allowOther) {
				l.push('\t\tallowOther: true,')
				l.push(`\t\totherPlaceholder: ${JSON.stringify(OTHER_PLACEHOLDER)},`)
			}
			if (!o.skippable) l.push('\t\tskippable: false,')
			l.push('\t\toptions: [')
			for (const option of q.options)
				l.push(
					`\t\t\t{ id: ${JSON.stringify(option.id)}, title: ${JSON.stringify(option.title)}, description: ${JSON.stringify(o.stacked ? option.long : option.short)} },`,
				)
			l.push('\t\t],')
			l.push('\t},')
		}
	}
	l.push(']')
	l.push('')
	l.push('<AskUserQuestions')
	l.push('\tquestions={questions}')
	l.push('\tonComplete={(answers) => console.log(answers)}')
	l.push('/>')
	return l.join('\n')
}

const pick = <T,>(values: readonly T[]) =>
	values[Math.floor(Math.random() * values.length)]!

const freeTextOnly = (values: PlaygroundValues) => values.type === 'freeText'

export const playground = {
	Component: AskUserQuestionsPlayground,
	controls: [
		{
			key: 'type',
			label: 'Type',
			section: 'Question',
			options: [
				{ value: 'options', label: 'Options' },
				{ value: 'freeText', label: 'Free text' },
			],
		},
		{
			key: 'layout',
			label: 'Layout',
			disabled: freeTextOnly,
			options: [
				{ value: 'inline', label: 'Inline' },
				{ value: 'stacked', label: 'Stacked' },
			],
		},
		{
			key: 'chip',
			label: 'Chip position',
			disabled: freeTextOnly,
			options: [
				{ value: 'right', label: 'Right' },
				{ value: 'left', label: 'Left' },
			],
		},
		{
			key: 'multiSelect',
			label: 'Multi-select',
			disabled: freeTextOnly,
			toggle: true,
		},
		{
			key: 'allowOther',
			label: 'Allow other',
			disabled: freeTextOnly,
			toggle: true,
		},
		{
			key: 'multiline',
			label: 'Multiline',
			disabled: (values) => !freeTextOnly(values),
			toggle: true,
		},
		{
			key: 'count',
			label: 'Questions',
			section: 'Flow',
			options: [
				{ value: '1', label: '1' },
				{ value: '2', label: '2' },
				{ value: '3', label: '3' },
			],
		},
		{ key: 'skippable', label: 'Skippable', toggle: true },
	],
	initial: {
		type: 'options',
		layout: 'inline',
		chip: 'right',
		multiSelect: false,
		allowOther: false,
		multiline: true,
		count: '3',
		skippable: true,
	},
	// FF's randomize.
	shuffle: () => ({
		type: pick(['options', 'options', 'options', 'freeText']),
		layout: pick(['inline', 'inline', 'stacked']),
		chip: pick(['right', 'right', 'left']),
		multiSelect: Math.random() > 0.6,
		allowOther: Math.random() > 0.7,
		multiline: Math.random() > 0.3,
		count: pick(['1', '2', '3']),
		skippable: Math.random() > 0.2,
	}),
	code,
	replay: true,
	stage: { padding: 'responsive', minHeight: 560, align: 'bottom' },
} satisfies Playground
