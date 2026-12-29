import { createSignal } from 'solid-js'

import { SignUpForm, type SignUpValues } from '~/patterns/blocks/signup-form'

export default function SignUpFormBasic() {
	const [error, setError] = createSignal<string>()
	const submit = async (values: SignUpValues) => {
		setError(undefined)
		await new Promise((resolve) => setTimeout(resolve, 1200))
		if (values.email.toLowerCase().startsWith('taken@')) {
			setError('That email is already registered.')
			throw new Error('Email already registered')
		}
	}
	return (
		<SignUpForm
			description="Sign up with taken@example.com to see the failure state."
			errorMessage={error()}
			onSubmit={submit}
		/>
	)
}
