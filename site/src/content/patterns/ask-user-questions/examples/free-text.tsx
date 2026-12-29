import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

const questions: AskUserQuestion[] = [
	{
		id: 'name',
		title: 'What should we call your workspace?',
		freeText: true,
		freeTextMultiline: false,
		freeTextPlaceholder: 'e.g. Acme Design',
	},
	{
		id: 'goal',
		title: "Describe what you're hoping to build.",
		freeText: true,
		freeTextPlaceholder: 'A sentence or two is plenty…',
	},
	{
		id: 'feedback',
		title: "Anything else you'd like us to know?",
		freeText: true,
		skippable: false,
		nextLabel: 'Finish',
	},
]

export default function Example() {
	return <AskUserQuestions questions={questions} />
}
