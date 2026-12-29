import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Field, FieldLabel } from '../../src/components/field'
import { IconFile, IconUser } from '../../src/components/icons'
import {
	createTokenInputController,
	TokenInput,
	TokenInputEditor,
	toText,
	type TokenInputValue,
} from '../../src/components/token-input'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuList,
} from '../../src/components/trigger-menu'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK TokenInput (docs/ui-sdk-migration/components/
// token-input.md); the e2e is tests/storybook/token-input.spec.ts and
// tests/conformance/token-input.contract.ts. Suggestions are the pre-bound
// `TriggerMenu` (`@celados/glaze/trigger-menu`), its rows drawn from `items`.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	stage: { display: 'flex', gap: 8, flexWrap: 'wrap' },
})

const secondary = () => button({ variant: 'secondary' })

export const people = [
	{ value: 'hollis', label: 'Hollis Grant' },
	{ value: 'ines', label: 'Inès Moreau' },
	{ value: 'kofi', label: 'Kofi Mensah' },
	{ value: 'wren', label: 'Wren Takahashi' },
]

const icon = (token: { type: string }) =>
	token.type === 'file'
		? IconFile
		: token.type === 'mention'
			? IconUser
			: undefined

/** The suggestions `@` opens: Glaze's Trigger Menu, its rows from `items`. */
function Mentions() {
	return (
		<TriggerMenu triggers={[{ char: '@', type: 'mention', items: people }]}>
			<TriggerMenuContent>
				<TriggerMenuList />
			</TriggerMenuContent>
		</TriggerMenu>
	)
}

const draft: TokenInputValue = [
	'Ask ',
	{ type: 'mention', value: 'ines', label: 'Inès Moreau' },
	' about ',
	{ type: 'file', value: 'src/routes.ts', label: 'routes.ts' },
]

/** Text with tokens; `@` suggests people; Backspace removes a token whole. */
export function TokenInputDefault(props: { empty?: boolean }) {
	const [value, setValue] = createSignal<TokenInputValue>(
		props.empty ? [] : draft,
	)
	return (
		<DemoColumn width={360}>
			<div {...stylex.props(styles.column)}>
				<TokenInput
					value={value()}
					onValueChange={(next) => setValue(next)}
					tokenIcon={icon}
				>
					<TokenInputEditor
						aria-label="Message"
						placeholder="Type @ to mention someone…"
					/>
					<Mentions />
				</TokenInput>
				<Readout name="value" label="Value">
					{toText(value())}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** `tokenDeletion="select"`: the first Backspace selects the token. */
export function TokenInputSelectFirst() {
	return (
		<DemoColumn width={360}>
			<TokenInput defaultValue={draft} tokenDeletion="select" tokenIcon={icon}>
				<TokenInputEditor aria-label="Prompt" />
			</TokenInput>
		</DemoColumn>
	)
}

/** `readOnly` and `disabled`: tokens without their remove glyph. */
export function TokenInputLocked() {
	return (
		<DemoColumn width={360}>
			<div {...stylex.props(styles.column)}>
				<TokenInput defaultValue={draft} readOnly>
					<TokenInputEditor aria-label="Read-only message" />
				</TokenInput>
				<TokenInput defaultValue={draft} disabled>
					<TokenInputEditor aria-label="Disabled message" />
				</TokenInput>
			</div>
		</DemoColumn>
	)
}

/** Inside a Field, with a controller inserting a token. */
export function TokenInputControllerCase() {
	const input = createTokenInputController()
	return (
		<DemoColumn width={360}>
			<div {...stylex.props(styles.column)}>
				<Field name="prompt">
					<FieldLabel>Prompt</FieldLabel>
					<TokenInput controller={input} tokenIcon={icon}>
						<TokenInputEditor placeholder="Describe the change…" />
					</TokenInput>
				</Field>
				<div {...stylex.props(styles.stage)}>
					<button
						type="button"
						onClick={() =>
							input.insert(
								{ type: 'file', value: 'README.md', label: 'README.md' },
								{ at: 'end' },
							)
						}
						{...secondary()}
					>
						Attach README.md
					</button>
					<button type="button" onClick={() => input.clear()} {...secondary()}>
						Clear
					</button>
				</div>
			</div>
		</DemoColumn>
	)
}
