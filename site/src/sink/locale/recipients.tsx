import { IconClipboard } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	createTokenInputController,
	fromText,
	TokenInput,
	TokenInputEditor,
	toText,
	type TokenCodec,
	type TokenInputValue,
} from '@celados/glaze/token-input'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

const email = /^(?:"?([^"<]*?)"?\s*<)?([^\s<>@,;]+@[^\s<>@,;]+\.[a-z]{2,})>?$/i

const emailCodec: TokenCodec = {
	format: (token) =>
		token.label === token.value
			? token.value
			: `${token.label} <${token.value}>`,
	escape: (raw, next) => (raw.trim() ? raw : next ? ', ' : ''),
	parse(raw) {
		const value: TokenInputValue = []
		for (const piece of raw.split(/[,;\n\t]+/)) {
			const trimmed = piece.trim()
			const match = email.exec(trimmed)
			if (match) {
				const [, name, address] = match
				value.push(
					{ type: 'email', value: address, label: name?.trim() || address },
					' ',
				)
			} else if (trimmed) {
				value.push(`${trimmed} `)
			}
		}
		return value
	},
}

const sheet = `Grace Hopper <grace@navy.mil>
Katherine Johnson <kj@nasa.gov>, alan@bletchley.uk
not-an-email; margaret@apollo.org`

const s = stylex.create({
	mail: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'minmax(0, 0.8fr) minmax(0, 1.2fr)',
			'@media (max-width: 640px)': 'minmax(0, 1fr)',
		},
		gridTemplateRows: 'auto auto auto',
		gap: '8px 16px',
		width: '100%',
		maxWidth: 600,
	},
	sheet: {
		gridRow: { default: 'span 3', '@media (max-width: 640px)': 'auto' },
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		padding: { default: 10, '@media (max-width: 640px)': 0 },
		borderWidth: { default: 1, '@media (max-width: 640px)': 0 },
		borderStyle: 'dashed',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	sheetText: {
		display: { default: null, '@media (max-width: 640px)': 'none' },
		flex: 1,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.6,
		color: colors.mutedForeground,
		whiteSpace: 'pre-wrap',
		overflowWrap: 'anywhere',
	},
	paste: { alignSelf: 'flex-start' },
	editor: { maxHeight: 124 },
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		margin: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	stray: { fontStyle: 'normal', color: danger.text },
	sends: {
		margin: 0,
		overflow: 'hidden',
		fontFamily: font.mono,
		fontSize: typography.fontSize1,
		lineHeight: 1.4,
		color: colors.mutedForeground,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
})

/** Paste a list of emails. */
export default function Recipients() {
	const recipients = createTokenInputController()
	const [value, setValue] = createSignal<TokenInputValue>(
		fromText('Ada Lovelace <ada@engine.org>', emailCodec),
	)
	const count = () => value().filter((part) => typeof part !== 'string').length
	const stray = () =>
		value()
			.filter((part) => typeof part === 'string')
			.join('')
			.trim()

	return (
		<div {...stylex.attrs(s.mail)}>
			<div {...stylex.attrs(s.sheet)}>
				<pre dir="ltr" {...stylex.attrs(s.sheetText)}>
					{sheet}
				</pre>
				<button
					type="button"
					onMouseDown={(event) => event.preventDefault()}
					onClick={() =>
						recipients.insert(fromText(sheet, emailCodec), { at: 'end' })
					}
					{...button({ variant: 'secondary', size: 'compact' }, s.paste)}
				>
					<IconClipboard aria-hidden="true" {...buttonStyle().icon()} />
					Paste these
				</button>
			</div>
			<TokenInput
				controller={recipients}
				value={value()}
				onValueChange={setValue}
				codec={emailCodec}
			>
				<TokenInputEditor
					aria-label="Recipients"
					placeholder="Paste names and emails"
					styles={s.editor}
				/>
			</TokenInput>
			<p aria-live="polite" {...stylex.attrs(s.foot)}>
				<span>
					{count()} {count() === 1 ? 'recipient' : 'recipients'}
					<Show when={stray()}>
						{(rest) => (
							<em {...stylex.attrs(s.stray)}> · “{rest()}” isn’t an email</em>
						)}
					</Show>
				</span>
				<button
					type="button"
					disabled={!value().length}
					onClick={() => recipients.clear()}
					{...button({ variant: 'ghost', size: 'compact' })}
				>
					Clear
				</button>
			</p>
			<p dir="ltr" {...stylex.attrs(s.sends)}>
				{toText(value(), emailCodec) || ' '}
			</p>
		</div>
	)
}
