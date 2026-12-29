import { IconCheck, IconCopy } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, Show } from 'solid-js'

import { CopyPromptButton } from './copy-prompt'

const s = stylex.create({
	// The last blocks of the Introduction's column (FF's app/docs/page.tsx): a
	// rule with 32px either side on top of the column's gap, then the prompt and
	// the commands 12px apart.
	block: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		marginBottom: 16,
	},
	rule: {
		width: '100%',
		marginBlock: 32,
		borderWidth: 0,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
	},
	// The prompt leads: the title and note on the left, the button on the
	// right. The commands follow.
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
	},
	titles: { display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 },
	title: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.title,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
	},
	note: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	or: { marginTop: 16 },
	line: {
		fontFamily: font.mono,
		width: 'fit-content',
		maxWidth: '100%',
		color: colors.foreground,
	},
	lineText: { overflow: 'hidden', textOverflow: 'ellipsis' },
	icon: { color: colors.mutedForeground },
})

/** A command as a button: a press copies it and its glyph turns to a check. */
function CopyLine(props: { value: string }) {
	const [copied, setCopied] = createSignal(false)
	createEffect(
		() => copied(),
		(done) => {
			if (!done) return
			const id = setTimeout(() => setCopied(false), 2000)
			return () => clearTimeout(id)
		},
	)
	return (
		<button
			type="button"
			aria-label={`Copy ${props.value}`}
			onClick={() =>
				void navigator.clipboard
					.writeText(props.value)
					.then(() => setCopied(true))
			}
			{...button({ variant: 'ghost', leadingIcon: true }, s.line)}
		>
			<Show
				when={copied()}
				fallback={<IconCopy {...buttonStyle().icon(s.icon)} />}
			>
				<IconCheck {...buttonStyle().icon(s.icon)} />
			</Show>
			<span {...stylex.attrs(s.lineText)}>{props.value}</span>
		</button>
	)
}

const COMMANDS = [
	'bun add @celados/glaze @ui-sdk/core @ui-sdk/solid',
	`skill add "{ repo: 'gh:celados/glaze/skills/glaze' }"`,
]

/**
 * The Introduction's Installation (FF's): "Copy install prompt", the same brief
 * as the settings panel's, then the commands to do it by hand.
 */
export function Installation() {
	return (
		<>
			<hr {...stylex.attrs(s.rule)} />
			<section {...stylex.attrs(s.block)} aria-labelledby="installation">
				<div {...stylex.attrs(s.head)}>
					<div {...stylex.attrs(s.titles)}>
						<h2 id="installation" {...stylex.attrs(s.title)}>
							Installation
						</h2>
						<p {...stylex.attrs(s.note)}>Paste it in your coding agent.</p>
					</div>
					<CopyPromptButton />
				</div>
				<p {...stylex.attrs(s.note, s.or)}>
					Or add the package, then Glaze's skill for your agent:
				</p>
				<For each={COMMANDS}>{(command) => <CopyLine value={command} />}</For>
			</section>
		</>
	)
}
