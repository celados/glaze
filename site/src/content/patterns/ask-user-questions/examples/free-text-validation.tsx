import {
	AskUserQuestions,
	type AskUserQuestion,
} from '~/patterns/agents/ask-user-questions'

const questions: AskUserQuestion[] = [
	{
		id: 'email',
		title: 'Your work email?',
		freeText: true,
		freeTextMultiline: false,
		freeTextPlaceholder: 'you@company.com',
		freeTextValidate: (value) =>
			/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
				? null
				: 'Please enter a valid email so we can reach out.',
	},
]

export default function Example() {
	return <AskUserQuestions questions={questions} />
}
