import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

const questions: AskUserQuestion[] = [
	{
		id: 'features',
		title: 'Which features should we prioritize?',
		multiSelect: true,
		options: [
			{
				id: 'dm',
				title: 'Dark mode',
				description: 'System-aware theme switching',
			},
			{
				id: 'a11y',
				title: 'Accessibility',
				description: 'Screen-reader and keyboard support',
			},
			{ id: 'perf', title: 'Performance', description: 'Faster initial load' },
			{
				id: 'i18n',
				title: 'Translations',
				description: 'Multi-language support',
			},
		],
		nextLabel: 'Continue',
	},
	{
		id: 'platforms',
		title: 'Which platforms do you target?',
		multiSelect: true,
		options: [
			{ id: 'web', title: 'Web', description: 'Desktop browsers' },
			{ id: 'ios', title: 'iOS', description: 'iPhone and iPad' },
			{ id: 'android', title: 'Android', description: 'Phones and tablets' },
			{
				id: 'desktop',
				title: 'Native desktop',
				description: 'macOS / Windows / Linux apps',
			},
		],
	},
	{
		id: 'integrations',
		title: 'Which integrations matter most?',
		multiSelect: true,
		options: [
			{
				id: 'slack',
				title: 'Slack',
				description: 'Notifications and approvals',
			},
			{ id: 'github', title: 'GitHub', description: 'PR and issue sync' },
			{ id: 'linear', title: 'Linear', description: 'Two-way ticket linking' },
			{ id: 'figma', title: 'Figma', description: 'Design hand-off' },
			{
				id: 'calendar',
				title: 'Calendar',
				description: 'Schedule-aware reminders',
			},
		],
	},
]

export default function Example() {
	return <AskUserQuestions questions={questions} />
}
