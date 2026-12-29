import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'

import { colors, font, size } from '../../src/styles/tokens.stylex'
import { input } from '../../src/stylex/input'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 288,
		maxWidth: '100%',
	},
	row: { display: 'flex', flexDirection: 'column', gap: 4 },
	label: {
		fontFamily: font.sans,
		fontSize: size.caption,
		color: colors.mutedForeground,
	},
	// An app's extra style composed after the recipe (it wins conflicts).
	mono: { fontFamily: font.mono, letterSpacing: '0.04em' },
	narrow: { width: 160 },
})

function Labeled(props: { label: string; children: JSX.Element }) {
	return (
		<label {...stylex.attrs(s.row)}>
			<span {...stylex.attrs(s.label)}>{props.label}</span>
			{props.children}
		</label>
	)
}

const Page = (props: { children: JSX.Element }) => (
	<div data-testid="input-preview" {...stylex.attrs(s.column)}>
		{props.children}
	</div>
)

/** `input()` on native `<input>` / `<textarea>`: one preview per state. */
export const InputDefault = () => (
	<Page>
		<Labeled label="Name">
			<input type="text" placeholder="Ada Lovelace" {...input()} />
		</Labeled>
	</Page>
)

export const InputSizes = () => (
	<Page>
		<Labeled label="Default size, rounded">
			<input type="text" placeholder="Search" {...input()} />
		</Labeled>
		<Labeled label="Compact">
			<input type="text" placeholder="Search" {...input({ size: 'compact' })} />
		</Labeled>
		<Labeled label="Pill">
			<input type="text" placeholder="Search" {...input({ shape: 'pill' })} />
		</Labeled>
		<Labeled label="Compact pill">
			<input
				type="text"
				placeholder="Search"
				{...input({ size: 'compact', shape: 'pill' })}
			/>
		</Labeled>
	</Page>
)

export const InputInvalid = () => (
	<Page>
		<Labeled label="Email">
			<input
				type="email"
				aria-invalid="true"
				value="not-an-email"
				{...input()}
			/>
		</Labeled>
	</Page>
)

export const InputDisabled = () => (
	<Page>
		<Labeled label="Workspace">
			<input type="text" disabled value="celados" {...input()} />
		</Labeled>
	</Page>
)

export const InputTextarea = () => (
	<Page>
		<Labeled label="Notes">
			<textarea placeholder="Write a note…" {...input({ multiline: true })} />
		</Labeled>
	</Page>
)

export const InputStyles = () => (
	<Page>
		<Labeled label="Extra style: monospace">
			<input type="text" value="3k9-QX-2204" {...input({}, s.mono)} />
		</Labeled>
		<Labeled label="Extra style: narrow">
			<input type="text" value="narrow" {...input({}, s.narrow)} />
		</Labeled>
	</Page>
)

export const InputUnderline = () => (
	<Page>
		<Labeled label="Name">
			<input
				type="text"
				placeholder="Ada Lovelace"
				{...input({ variant: 'underline' })}
			/>
		</Labeled>
		<Labeled label="Notes">
			<textarea
				placeholder="Write a note…"
				{...input({ multiline: true, variant: 'underline' })}
			/>
		</Labeled>
		<Labeled label="Email (invalid)">
			<input
				type="email"
				aria-invalid="true"
				value="not-an-email"
				{...input({ variant: 'underline' })}
			/>
		</Labeled>
		<Labeled label="Workspace (disabled)">
			<input
				type="text"
				disabled
				value="celados"
				{...input({ variant: 'underline' })}
			/>
		</Labeled>
	</Page>
)
