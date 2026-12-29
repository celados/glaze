import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

const questions: AskUserQuestion[] = [
	{
		id: 'experience',
		title: 'How long have you been using the product?',
		options: [
			{
				id: 'new',
				title: 'Less than a week',
				description: 'Just getting started',
			},
			{
				id: 'mid',
				title: 'A few months',
				description: 'Comfortable with basics',
			},
			{ id: 'long', title: 'Over a year', description: 'Power user' },
		],
	},
	{
		id: 'frequency',
		title: 'How often do you use it?',
		options: [
			{ id: 'daily', title: 'Daily', description: 'Part of my routine' },
			{
				id: 'weekly',
				title: 'A few times a week',
				description: 'When the work calls for it',
			},
			{
				id: 'monthly',
				title: 'A few times a month',
				description: 'Occasional use',
			},
			{ id: 'rarely', title: 'Rarely', description: 'Once in a while' },
		],
	},
	{
		id: 'recommend',
		title: 'Would you recommend it to a colleague?',
		options: [
			{ id: 'yes', title: 'Yes', description: 'Already have' },
			{ id: 'maybe', title: 'Maybe', description: 'Depends on the role' },
			{ id: 'no', title: 'Not yet', description: 'Needs more polish first' },
		],
	},
]

export default function Example() {
	return (
		<AskUserQuestions
			questions={questions}
			onSkip={(id, index) => console.log('skipped', id, index)}
		/>
	)
}
