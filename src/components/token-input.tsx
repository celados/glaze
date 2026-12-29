import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/token-input'
import {
	createContext,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { TokenInputStyleOptions } from '../stylex/token-input'

import { withStyleX } from '../stylex/compose'
import { tokenInputStyle } from '../stylex/token-input'
import { IconX } from './icons'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

// The Fluid token input on UI SDK's TokenInput (docs/ui-sdk-migration/
// components/token-input.md): a text field that holds tokens (people, files,
// tags) beside the text, each moving, deleting and copying as one piece. UI SDK
// owns the editor (a multi-line `textbox`), the value (text and tokens), the
// caret around tokens, Backspace and Delete (`tokenDeletion`), undo, the
// clipboard codec, submit, the form input, and the Trigger Menu that suggests
// tokens. Glaze adds the look: the field box with its placeholder, and each
// token as a chip with an optional glyph and a remove glyph. Built from public
// layers only: `primitives/token-input`, `stylex/token-input`. Suggestions are
// a `TriggerMenu` (`@ui-sdk/solid/trigger-menu`) the app puts in.

export {
	createTokenInputController,
	fromText,
	toLabel,
	toText,
	type Token,
	type TokenCodec,
	type TokenDeletion,
	type TokenInputController,
	type TokenInputValue,
	type TokenInputValueChangeDetails,
	type TokenInputValueChangeReason,
} from '@ui-sdk/solid/token-input'

type SizeName = NonNullable<TokenInputStyleOptions['size']>

const TokenInputContext = createContext<{ size: () => SizeName | undefined }>()

type TokenInputOwn = {
	/** Pins the field to one density step; omitted, it follows the size theme. */
	size?: SizeName
	/** A glyph for a token, by its type (a file, a person); none by default. */
	tokenIcon?: (token: Sdk.Token) => IconComponent | undefined
}

/**
 * UI SDK's `TokenInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/token-input.md`): `value` / `defaultValue` /
 * `onValueChange(value, details)`, `onSubmit`, `submitShortcut`,
 * `tokenDeletion`, `copy`, `codec`, `getTokenDescription`, `history`, `name`,
 * `form`, `required`, `disabled`, `readOnly`, `controller`
 * (`createTokenInputController()`). `renderToken` is withheld: Glaze draws each
 * token (its label, an optional glyph from `tokenIcon`, a remove glyph).
 * `children` are the editor and an optional `TriggerMenu`. The root renders no
 * element of its own.
 */
export type TokenInputProps = Omit<
	ComponentProps<typeof Sdk.TokenInput>,
	keyof TokenInputOwn | 'renderToken'
> &
	TokenInputOwn

/** Fluid Functionalism token input: the value, and how each token looks. */
export function TokenInput(props: TokenInputProps) {
	const rest = omit(props, 'size', 'tokenIcon')
	const look = tokenInputStyle()
	const renderToken = (token: Sdk.Token) => {
		const Icon = dynamic(() => props.tokenIcon?.(token))
		return (
			<Sdk.TokenInputToken {...look.token()}>
				<Show when={props.tokenIcon?.(token)}>
					<Icon {...decorative} {...look.tokenIcon()} />
				</Show>
				<span {...look.tokenText()}>{token.label}</span>
				<Sdk.TokenInputTokenRemove {...look.remove()}>
					<IconX aria-hidden="true" {...look.removeIcon()} />
				</Sdk.TokenInputTokenRemove>
			</Sdk.TokenInputToken>
		)
	}
	return (
		<TokenInputContext value={{ size: () => props.size }}>
			<Sdk.TokenInput {...rest} renderToken={renderToken} />
		</TokenInputContext>
	)
}

type TokenInputEditorOwn = {
	/** StyleX overrides for the editor, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `TokenInputEditor` props verbatim (`placeholder`, `render`, and the
 * editor's native attributes; name it with `aria-label` or a Field label), plus
 * Glaze's style props. Its content is UI SDK's.
 */
export type TokenInputEditorProps = Omit<
	ComponentProps<typeof Sdk.TokenInputEditor>,
	keyof TokenInputEditorOwn
> &
	TokenInputEditorOwn

/**
 * The field box: a hairline that darkens to the neutral ring on focus, the
 * placeholder while empty, growing a line at a time up to eight, then
 * scrolling.
 */
export function TokenInputEditor(props: TokenInputEditorProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	const tokenInput = useContext(TokenInputContext)
	const look = () => tokenInputStyle({ size: tokenInput?.size() })
	return (
		<Sdk.TokenInputEditor
			{...rest}
			{...withStyleX(() => look().editor(props.styles), props)}
		/>
	)
}
