import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import type { SignUpValues } from '../../../patterns/blocks/signup-form'

import { SignUpForm } from '../../../patterns/blocks/signup-form'
import { colors } from '../../../src/styles/tokens.stylex'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	signup: {
		display: 'flex',
		width: '100%',
		justifyContent: 'center',
		paddingBlock: 16,
	},
	signIn: {
		fontWeight: 500,
		color: colors.foreground,
		textDecoration: 'underline',
		textUnderlineOffset: 4,
	},
})

function delay() {
	const timers = new Set<ReturnType<typeof setTimeout>>()
	onCleanup(() => {
		for (const timer of timers) clearTimeout(timer)
	})
	return (ms: number) =>
		new Promise<void>((resolve) => {
			const timer = setTimeout(() => {
				timers.delete(timer)
				resolve()
			}, ms)
			timers.add(timer)
		})
}

function SignUpFormPreview() {
	const [error, setError] = createSignal<string>(),
		wait = delay()
	const submit = async (values: SignUpValues) => {
		setError(undefined)
		await wait(1200)
		if (values.email.toLowerCase().startsWith('taken@')) {
			setError('That email is already registered.')
			throw new Error('Email already registered')
		}
	}
	return (
		<div {...stylex.attrs(s.signup)}>
			<SignUpForm
				description="Sign up with taken@example.com to see the failure state."
				errorMessage={error()}
				onSubmit={submit}
				footer={
					<>
						Already have an account?{' '}
						<button type="button" {...stylex.attrs(s.signIn)}>
							Sign in
						</button>
					</>
				}
			/>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Sign Up Form' } satisfies Meta

export default meta

/**
 * A validated account form with password strength and asynchronous submit
 * states.
 */
export const Default = previewStory(() => <SignUpFormPreview />)
