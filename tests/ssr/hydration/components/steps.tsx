import { onSettled } from 'solid-js'

import { Steps } from '../../../../patterns/blocks/steps'

export const claim = '[data-testid="steps"] *'

/** Counts each panel's mounts on the page, by step label. */
function Panel(props: { name: string }) {
	onSettled(() => {
		const w = window as unknown as { stepsPanelMounts?: string[] }
		;(w.stepsPanelMounts ??= []).push(props.name)
	})
	return <p>{props.name} panel</p>
}

// The steps' content as getters, the way an app writes JSX in a data object
// that is read more than once: without controls, deciding whether the steps
// have a body must not build a panel the render then builds again.
export function Fixture() {
	return (
		<div data-testid="steps">
			<Steps
				controls={false}
				items={[
					{
						label: 'Account',
						get content() {
							return <Panel name="Account" />
						},
					},
					{
						label: 'Workspace',
						get content() {
							return <Panel name="Workspace" />
						},
					},
				]}
			/>
		</div>
	)
}
