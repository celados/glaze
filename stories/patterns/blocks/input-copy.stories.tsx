import type { JSX } from '@solidjs/web'
import type { Meta } from 'storybook-solidjs-vite'

import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import {
	InputCopy,
	type InputCopyProps,
} from '../../../patterns/blocks/input-copy'
import { Readout } from '../../fluid/input-story'
import { previewStory } from '../../previews/preview-story'

// One story per section of FF's InputCopy docs page (app/docs/input-copy/
// page.tsx), in page order, each in the page's `w-72` (288px) box, then the
// states a press leads to: copied, failed, and the compact density. The site's
// page shows the same sections (site/src/content/patterns/input-copy).
const meta = { title: 'Patterns/Blocks/Input Copy' } satisfies Meta

export default meta

const command =
	'npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json'

const s = stylex.create({
	box: { width: 288 },
	// FF `flex flex-col gap-4`
	stack: { display: 'flex', flexDirection: 'column', gap: 16 },
	// FF `flex flex-col gap-2`
	callback: { display: 'flex', flexDirection: 'column', gap: 8 },
	// FF `text-site-caption text-muted-foreground px-1`
	count: {
		margin: 0,
		paddingInline: 4,
		fontFamily: font.sans,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
})

function Box(props: { stack?: boolean; children: JSX.Element }) {
	return (
		<div
			data-testid="input-copy"
			{...stylex.attrs(s.box, props.stack && s.stack)}
		>
			{props.children}
		</div>
	)
}

/** "Basic": the icon variant, no label. */
export const Basic = previewStory(() => (
	<Box>
		<InputCopy value={command} />
	</Box>
))

/** "With Label". */
export const WithLabel = previewStory(() => (
	<Box>
		<InputCopy label="Install command" value={command} />
	</Box>
))

/** "Button Variant". */
export const ButtonVariant = previewStory(() => (
	<Box>
		<InputCopy variant="button" value={command} />
	</Box>
))

/** "Left Aligned": the copy action before the value, both variants. */
export const LeftAligned = previewStory(() => (
	<Box stack>
		<InputCopy align="left" value={command} />
		<InputCopy variant="button" align="left" value={command} />
	</Box>
))

/** "Disabled". */
export const Disabled = previewStory(() => (
	<Box>
		<InputCopy label="Invite code" value="ABCD-1234-EFGH" disabled />
	</Box>
))

/** "Copy Callback": `onCopy` counts the copies. */
export const CopyCallback = previewStory(() => {
	const [copies, setCopies] = createSignal(0)
	return (
		<div data-testid="input-copy" {...stylex.attrs(s.box, s.callback)}>
			<InputCopy
				label="Share link"
				value="https://fluidfunctionalism.com/r/input-copy"
				onCopy={() => setCopies((count) => count + 1)}
			/>
			<p {...stylex.attrs(s.count)}>
				Copied {copies()} {copies() === 1 ? 'time' : 'times'}
			</p>
			<Readout name="copies">{copies()}</Readout>
		</div>
	)
})

/**
 * A row pressed once on mount, its result held (an hour's `timeout`) so the
 * state can be looked at; `write` stands in for the clipboard.
 */
function Pressed(props: InputCopyProps) {
	let box: HTMLDivElement | undefined
	onSettled(() => {
		box?.querySelector('button')?.click()
	})
	return (
		<div ref={box}>
			<InputCopy timeout={60 * 60 * 1000} {...props} />
		</div>
	)
}

/** After a copy: the check (icon) and the check with Copied (button). */
export const Copied = previewStory(() => (
	<Box stack>
		<Pressed value={command} write={() => {}} />
		<Pressed variant="button" value={command} write={() => {}} />
	</Box>
))

/** A refused write: the red × (icon) and × with Failed (button). */
export const Failed = previewStory(() => (
	<Box stack>
		<Pressed
			value={command}
			write={() => Promise.reject(new Error('Refused'))}
		/>
		<Pressed
			variant="button"
			value={command}
			write={() => Promise.reject(new Error('Refused'))}
		/>
	</Box>
))

/** `size="compact"`: the 26px row of the compact density, both variants. */
export const Compact = previewStory(() => (
	<Box stack>
		<InputCopy size="compact" label="Install command" value={command} />
		<InputCopy size="compact" variant="button" value={command} />
	</Box>
))
