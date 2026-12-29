// Ported from vercel-labs/ui apps/docs/app/sink/tiles/records.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the React shell rewritten in Solid over UI SDK's input history.
import { kbd } from '@celados/glaze/stylex/kbd'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createInputHistory, isComposing } from '@ui-sdk/core'
import { createSignal, For } from 'solid-js'

const seededCommands = [
	'git status',
	'pnpm test --filter core',
	'deploy --env preview',
]

function respond(command: string) {
	const [name] = command.split(/\s+/)
	if (name === 'git') return 'On branch main. Nothing to commit.'
	if (name === 'pnpm') return '✓ 312 tests passed in 4.1s'
	if (name === 'deploy') {
		return command.includes('prod')
			? 'Queued build #483 → production'
			: 'Queued build #483 → preview'
	}
	if (name === 'help') return 'Try git, pnpm, deploy or clear.'
	return `command not found: ${name}`
}

const rise = stylex.keyframes({
	from: { opacity: 0, translate: '0 4px' },
})

const s = stylex.create({
	term: {
		display: 'flex',
		flexDirection: 'column',
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			':has(input:focus-visible)': brand.accent,
		},
		borderRadius: shape.container,
		backgroundColor: colors.card,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.45,
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		paddingBlock: 7,
		paddingInline: 10,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	dots: { display: 'flex', gap: 4 },
	dot: {
		width: 7,
		height: 7,
		borderRadius: shape.round,
		backgroundColor: colors.border,
	},
	log: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		flex: 1,
		gap: 6,
		minHeight: 0,
		margin: 0,
		paddingTop: 8,
		paddingInline: 10,
		paddingBottom: 0,
		overflow: 'hidden',
		listStyle: 'none',
		maskImage: 'linear-gradient(to bottom, transparent, black 28px)',
	},
	line: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		animationName: rise,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
	},
	clip: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
	out: { color: colors.mutedForeground },
	prompt: { marginInlineEnd: 6, color: brand.accent },
	input: {
		display: 'flex',
		alignItems: 'center',
		paddingTop: 6,
		paddingInline: 10,
		paddingBottom: 8,
	},
	field: {
		flex: 1,
		minWidth: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.cardForeground,
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		outline: 'none',
		caretColor: brand.accent,
		'::placeholder': { color: colors.mutedForeground },
	},
	hint: {
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		margin: 0,
		paddingBlock: 6,
		paddingInline: 10,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		fontSize: typography.fontSize1,
		color: colors.mutedForeground,
	},
	gap: { marginInlineStart: 8 },
})

type Line = { id: number; command: string; output: string }

/** A prompt that keeps what ran: ↑ and ↓ walk the history, and an IME composing is left alone. */
export default function CommandLine() {
	let field!: HTMLInputElement
	let commands: readonly string[] = seededCommands
	const [lines, setLines] = createSignal<Line[]>([
		{
			id: 0,
			command: 'deploy --env preview',
			output: respond('deploy --env preview'),
		},
	])
	const history = createInputHistory({
		entries: () => commands,
		read: () => field?.value ?? '',
		write: (value) => {
			if (field) field.value = value
		},
	})

	const run = () => {
		const command = field.value.trim()
		if (!command) return
		field.value = ''
		commands = [...commands, command]
		if (command === 'clear') {
			setLines([])
			return
		}
		const line = { id: commands.length, command, output: respond(command) }
		setLines((current) => [...current, line].slice(-3))
	}

	return (
		<div {...stylex.props(s.term)}>
			<div {...stylex.props(s.bar)} aria-hidden="true">
				<span {...stylex.props(s.dots)}>
					<i {...stylex.props(s.dot)} />
					<i {...stylex.props(s.dot)} />
					<i {...stylex.props(s.dot)} />
				</span>
				<span>~/atlas</span>
			</div>
			<ol {...stylex.props(s.log)} aria-live="polite" aria-label="Output">
				<For each={lines()} keyed={(line) => line.id}>
					{(line) => (
						<li {...stylex.props(s.line)}>
							<span {...stylex.props(s.clip)}>
								<span {...stylex.props(s.prompt)} aria-hidden="true">
									›
								</span>
								{line().command}
							</span>
							<span {...stylex.props(s.clip, s.out)}>{line().output}</span>
						</li>
					)}
				</For>
			</ol>
			<div {...stylex.props(s.input)}>
				<span {...stylex.props(s.prompt)} aria-hidden="true">
					›
				</span>
				<input
					ref={field}
					type="text"
					aria-label="Command"
					placeholder="Type a command"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					{...stylex.props(s.field)}
					onKeyDown={(event) => {
						if (history.keydown(event)) return
						if (event.key === 'Enter' && !isComposing(event)) {
							event.preventDefault()
							run()
						}
					}}
				/>
			</div>
			<p {...stylex.props(s.hint)} aria-hidden="true">
				<kbd {...kbd()}>↑</kbd>
				<kbd {...kbd()}>↓</kbd> history <kbd {...kbd(s.gap)}>⏎</kbd> run
			</p>
		</div>
	)
}
