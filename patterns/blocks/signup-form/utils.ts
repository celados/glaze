export type SignUpValues = {
	name: string
	email: string
	password: string
	confirmPassword: string
	terms: boolean
}
export type SignUpErrors = Partial<Record<keyof SignUpValues, string>>
export const emptySignUpValues: SignUpValues = {
	name: '',
	email: '',
	password: '',
	confirmPassword: '',
	terms: false,
}
export function passwordStrength(password: string) {
	if (password.length < 8) return 0
	return Math.min(
		4,
		1 +
			Number(password.length >= 12) +
			Number(password.length >= 16) +
			Number(
				[/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) =>
					pattern.test(password),
				).length >= 3,
			),
	)
}
export function validateSignUp(values: SignUpValues): SignUpErrors {
	const errors: SignUpErrors = {}
	if (!values.name.trim()) errors.name = 'Enter your name.'
	// Match the source's permissive UI check; delivery verification belongs to the consumer.
	if (!values.email.trim()) errors.email = 'Enter your email.'
	else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
		errors.email = "That doesn't look like an email address."
	if (!values.password) errors.password = 'Choose a password.'
	else if (values.password.length < 8)
		errors.password = 'Use at least 8 characters.'
	if (!values.confirmPassword) errors.confirmPassword = 'Confirm your password.'
	else if (values.confirmPassword !== values.password)
		errors.confirmPassword = "Passwords don't match."
	if (!values.terms) errors.terms = 'Accept the terms to continue.'
	return errors
}
