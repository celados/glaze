import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

const questions: AskUserQuestion[] = [
	{
		id: 'role',
		title: 'Pick your role',
		chipPosition: 'left',
		options: [
			{ id: 'design', title: 'Designer', description: 'Prototyping flows' },
			{ id: 'eng', title: 'Engineer', description: 'Shipping production UI' },
			{ id: 'pm', title: 'PM', description: 'Aligning the team' },
		],
	},
	{
		id: 'template',
		title: 'Which starting template fits your project?',
		chipPosition: 'left',
		layout: 'stacked',
		options: [
			{
				id: 'marketing',
				title: 'Marketing site',
				description:
					'Hero, features grid, pricing, footer. Best when you need to ship a story-driven page fast.',
			},
			{
				id: 'chat',
				title: 'AI chat app',
				description:
					'InputMessage, ThinkingSteps and message bubbles wired together. Ideal for assistants and copilots.',
			},
			{
				id: 'admin',
				title: 'Admin dashboard',
				description:
					'Sidebar shell, sortable tables, and form-heavy detail views. Built for back-office tools.',
			},
		],
	},
	{
		id: 'frameworks',
		title: 'Where will you ship these components?',
		chipPosition: 'left',
		multiSelect: true,
		nextLabel: 'Continue',
		options: [
			{ id: 'next', title: 'Next.js', description: 'App Router projects' },
			{ id: 'remix', title: 'Remix', description: 'Full-stack apps' },
			{ id: 'vite', title: 'Vite + React', description: 'SPAs and dashboards' },
			{ id: 'astro', title: 'Astro', description: 'Content-first sites' },
		],
	},
	{
		id: 'feedback',
		title: 'Anything else we should build?',
		chipPosition: 'left',
		options: [
			{
				id: 'data',
				title: 'Data table',
				description: 'Sortable, filterable rows',
			},
			{
				id: 'calendar',
				title: 'Calendar',
				description: 'Date picker and range',
			},
			{
				id: 'command',
				title: 'Command menu',
				description: 'Fast keyboard launcher',
			},
		],
		allowOther: true,
		otherPlaceholder: 'Tell us in a few lines…',
	},
	{
		id: 'recommend',
		title: 'Would you recommend Fluid Functionalism?',
		chipPosition: 'left',
		skippable: false,
		options: [
			{ id: 'yes', title: 'Yes', description: 'Already have' },
			{ id: 'soon', title: 'Soon', description: 'Once it covers more ground' },
			{ id: 'unsure', title: 'Not sure yet', description: 'Still evaluating' },
		],
	},
]

export default function Example() {
	return <AskUserQuestions questions={questions} />
}
