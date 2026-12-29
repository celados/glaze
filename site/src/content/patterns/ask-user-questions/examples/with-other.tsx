import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

const questions: AskUserQuestion[] = [
	{
		id: 'blocker',
		title: "What's blocking you most right now?",
		options: [
			{ id: 'scope', title: 'Scope', description: 'Too much on the plate' },
			{ id: 'review', title: 'Review', description: 'Waiting on feedback' },
			{ id: 'infra', title: 'Infra', description: 'Tooling slows me down' },
		],
		allowOther: true,
		otherPlaceholder: 'Describe in your own words…',
	},
	{
		id: 'improve',
		title: 'Which area needs the most improvement?',
		options: [
			{ id: 'speed', title: 'Speed', description: 'Make the loop faster' },
			{
				id: 'clarity',
				title: 'Clarity',
				description: 'Sharpen what good looks like',
			},
			{
				id: 'alignment',
				title: 'Alignment',
				description: 'Get on the same page sooner',
			},
			{ id: 'quality', title: 'Quality', description: 'Raise the craft bar' },
		],
		allowOther: true,
	},
	{
		id: 'easier',
		title: 'What would make your week easier?',
		options: [
			{
				id: 'fewer',
				title: 'Fewer meetings',
				description: 'Reclaim deep work time',
			},
			{
				id: 'decisions',
				title: 'Faster decisions',
				description: 'Unblock without escalation',
			},
			{
				id: 'context',
				title: 'More context',
				description: 'Know the why upfront',
			},
		],
		allowOther: true,
		otherPlaceholder: 'Anything else?',
	},
]

export default function Example() {
	return <AskUserQuestions questions={questions} />
}
