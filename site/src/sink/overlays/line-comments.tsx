// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §18 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a comment bubble pinned to a diff line with core's `position` and `bindLayer`, no
// popup component.
import { IconMessageCircle } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { surface } from '@celados/glaze/stylex/surface'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindLayer, position } from '@ui-sdk/core'
import { createEffect, createSignal, For, Show } from 'solid-js'

const backoffLines = [
	{ n: 12, kind: '', code: 'export function nextDelay(attempt: number) {' },
	{ n: 13, kind: 'del', code: '  return BASE_MS * 2 ** attempt' },
	{ n: 14, kind: 'add', code: '  const raw = BASE_MS * 2 ** attempt' },
	{ n: 15, kind: 'add', code: '  return Math.min(raw, MAX_MS) + jitter()' },
	{ n: 16, kind: '', code: '}' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'
const open = ':is([data-open])'

const popIn = stylex.keyframes({ from: { opacity: 0, scale: 0.96 } })

const s = stylex.create({
	root: { width: '100%', maxWidth: 256 },
	file: {
		margin: 0,
		marginBottom: 8,
		paddingInline: 2,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	code: {
		margin: 0,
		paddingBlock: 6,
		paddingInline: 0,
		overflow: 'hidden',
		listStyle: 'none',
		borderRadius: shape.container,
	},
	line: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		boxSizing: 'border-box',
		width: '100%',
		height: 26,
		paddingBlock: 0,
		paddingInline: '0 10px',
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1,
		textAlign: 'start',
		cursor: 'pointer',
		backgroundImage: {
			default: null,
			':hover': {
				default: null,
				[canHover]: `linear-gradient(${colors.hover}, ${colors.hover})`,
			},
		},
		boxShadow: {
			default: null,
			[open]: `inset 3px 0 0 ${brand.accent}, inset 0 0 0 999px color-mix(in oklab, ${brand.accent} 12%, transparent)`,
		},
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	add: { backgroundColor: success.soft, color: colors.cardForeground },
	del: { backgroundColor: danger.soft },
	n: {
		flex: 'none',
		width: 30,
		textAlign: 'end',
		// Muted ink as is: fainter, the gutter drops under 3:1.
		color: colors.mutedForeground,
	},
	lineCode: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		whiteSpace: 'pre',
		textOverflow: 'ellipsis',
		font: 'inherit',
	},
	note: { flex: 'none', width: 14, height: 14, color: brand.accent },
	bubble: {
		position: 'fixed',
		inset: 'auto',
		boxSizing: 'border-box',
		width: 248,
		margin: 0,
		padding: 10,
		overflow: 'visible',
		borderWidth: 0,
		borderRadius: shape.container,
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		transformOrigin: 'var(--transform-origin, top)',
		animationName: popIn,
		animationDuration: motion.moderateDuration,
		animationTimingFunction: 'ease-out',
	},
	textarea: { minHeight: 0, fontSize: typography.fontSize4 },
	actions: {
		display: 'flex',
		justifyContent: 'flex-end',
		gap: 6,
		marginTop: 8,
	},
})

/** Press a line (or focus it and press Enter) to comment; Escape or a press outside dismisses. */
export default function LineComments() {
	const [openLine, setOpenLine] = createSignal<number | null>(null)
	const [draft, setDraft] = createSignal('')
	const [notes, setNotes] = createSignal<Record<number, string>>({
		15: 'Jitter fixes the thundering herd.',
	})
	const anchors = new Map<number, HTMLButtonElement>()
	let bubble: HTMLDivElement | undefined

	// While a line is open, the bubble is a layer of its own (Escape and outside presses close
	// it) placed under the line's end; both stop when it closes or moves to another line.
	createEffect(
		() => openLine(),
		(line) => {
			const anchor = line === null ? undefined : anchors.get(line)
			if (!bubble || !anchor) return
			const el = bubble
			const stopLayer = bindLayer(el, {
				topLayer: true,
				contains: (target) => anchor.contains(target),
				onDismiss: (reason) => {
					setOpenLine(null)
					if (reason === 'escape-key') anchor.focus()
				},
			})
			const stopPosition = position(anchor, el, {
				side: 'bottom',
				align: 'end',
				sideOffset: 6,
				collisionPadding: 12,
			})
			el.querySelector('textarea')?.focus()
			return () => {
				stopPosition()
				stopLayer()
			}
		},
	)

	/** Closes the bubble, keeping the draft as the line's note when asked, and returns focus to the line. */
	function close(keep: boolean) {
		const line = openLine()
		if (line === null) return
		const text = draft().trim()
		if (keep && text) setNotes((all) => ({ ...all, [line]: text }))
		setOpenLine(null)
		anchors.get(line)?.focus()
	}

	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.file)}>src/queue/backoff.ts</p>
			<ol {...surface({ level: 2 }, s.code)}>
				<For each={backoffLines}>
					{(line) => (
						<li>
							<button
								type="button"
								ref={(el) => anchors.set(line.n, el)}
								aria-expanded={openLine() === line.n ? 'true' : 'false'}
								aria-label={`Line ${line.n}: ${line.code.trim()}. Comment`}
								data-open={openLine() === line.n ? '' : undefined}
								{...stylex.props(
									s.line,
									line.kind === 'add' && s.add,
									line.kind === 'del' && s.del,
								)}
								onClick={() => {
									setDraft(notes()[line.n] ?? '')
									setOpenLine(openLine() === line.n ? null : line.n)
								}}
							>
								<span {...stylex.props(s.n)}>{line.n}</span>
								<code {...stylex.props(s.lineCode)}>{line.code}</code>
								<Show when={notes()[line.n]}>
									<IconMessageCircle
										role="img"
										aria-label="Has a comment"
										{...stylex.props(s.note)}
									/>
								</Show>
							</button>
						</li>
					)}
				</For>
			</ol>
			<Show when={openLine() !== null}>
				<div
					ref={(el) => (bubble = el)}
					role="dialog"
					aria-label={`Comment on line ${openLine()}`}
					{...surface({ level: 3 }, s.bubble)}
				>
					<textarea
						rows={2}
						placeholder="Leave a comment"
						aria-label="Comment"
						value={draft()}
						onInput={(event) => setDraft(event.currentTarget.value)}
						onKeyDown={(event) => {
							if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
								close(true)
						}}
						{...input({ multiline: true }, s.textarea)}
					/>
					<div {...stylex.props(s.actions)}>
						<button
							type="button"
							{...button({ variant: 'ghost', size: 'compact' })}
							onClick={() => close(false)}
						>
							Discard
						</button>
						<button
							type="button"
							{...button({ size: 'compact' })}
							onClick={() => close(true)}
						>
							Comment
						</button>
					</div>
				</div>
			</Show>
		</div>
	)
}
