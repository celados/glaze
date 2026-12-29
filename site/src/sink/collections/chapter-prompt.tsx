import { IconBookmark, IconSend } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	createTokenInputController,
	TokenInput,
	TokenInputEditor,
	type TokenInputValue,
} from '@celados/glaze/token-input'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuEmpty,
	TriggerMenuItem,
	TriggerMenuList,
	type TriggerMenuDataItem,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { text } from './shared'

const chapters = [
	{ value: 'ch-1', label: 'Barometer' },
	{ value: 'ch-2', label: 'The Long Fog' },
	{ value: 'ch-3', label: 'Hailstones' },
	{ value: 'ch-4', label: 'Thaw' },
	{ value: 'ch-5', label: 'Lightning Rods' },
	{ value: 'epilogue', label: 'Clear Skies' },
]

const promptStart: TokenInputValue = [
	'Compare ',
	{ type: 'chapter', value: 'ch-2', label: 'The Long Fog' },
	' with ',
	{ type: 'chapter', value: 'ch-4', label: 'Thaw' },
	' ',
]

const s = stylex.create({
	prompt: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	// The composer: the editor and its footer inside one box, the box ringed
	// in the editor's own focus color while anything in it has focus.
	box: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		padding: 4,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':focus-within': `inset 0 0 0 1px color-mix(in oklab, ${colors.foreground} 40%, transparent)`,
		},
	},
	editor: {
		minHeight: 52,
		boxShadow: 'none',
		backgroundColor: 'transparent',
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		paddingInlineStart: 8,
	},
	send: { flex: 'none' },
})

/** Chapters drop in as tokens. */
export default function ChapterPrompt() {
	const prompt = createTokenInputController()
	const [asked, setAsked] = createSignal<string | null>(null)
	const send = (value: TokenInputValue) => {
		const count = value.filter((part) => typeof part !== 'string').length
		if (!prompt.getLabel().trim()) return
		setAsked(
			count === 1 ? 'Asked about 1 chapter.' : `Asked about ${count} chapters.`,
		)
		prompt.clear()
	}
	return (
		<div {...stylex.props(s.prompt)}>
			<span {...stylex.props(text.label)}>A Thousand Small Weathers</span>
			<div {...stylex.props(s.box)}>
				<TokenInput
					controller={prompt}
					defaultValue={promptStart}
					onSubmit={send}
					tokenIcon={() => IconBookmark}
				>
					<TokenInputEditor
						aria-label="Question about the book"
						placeholder="Ask about a chapter"
						styles={s.editor}
					/>
					<TriggerMenu
						triggers={[{ char: '@', type: 'chapter', items: chapters }]}
					>
						<TriggerMenuContent>
							<TriggerMenuEmpty>No chapter matches.</TriggerMenuEmpty>
							<TriggerMenuList>
								{(state) => (
									<For each={state.items as TriggerMenuDataItem[]}>
										{(item) => (
											<TriggerMenuItem
												value={item.value}
												label={item.label}
												icon={IconBookmark}
											/>
										)}
									</For>
								)}
							</TriggerMenuList>
						</TriggerMenuContent>
					</TriggerMenu>
				</TokenInput>
				<div {...stylex.props(s.foot)}>
					<span {...stylex.props(text.sub)} aria-live="polite">
						{asked() ?? '@ adds a chapter'}
					</span>
					<button
						type="button"
						aria-label="Ask"
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => send(prompt.getValue())}
						{...button({ iconOnly: true, size: 'compact' }, s.send)}
					>
						<IconSend {...buttonStyle().icon()} />
					</button>
				</div>
			</div>
		</div>
	)
}
