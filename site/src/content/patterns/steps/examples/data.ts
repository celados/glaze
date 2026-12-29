import type { StepsItem } from '~/patterns/blocks/steps'

/** A three-step setup flow, shared by the examples and the stories. */
export const setupSteps: StepsItem[] = [
	{ label: 'Account', content: 'Create the account you sign in with.' },
	{ label: 'Workspace', content: 'Name the workspace your team shares.' },
	{ label: 'Invite', content: 'Invite the people you work with.' },
]

export const setupCompleted = 'All set. The workspace is ready.'
