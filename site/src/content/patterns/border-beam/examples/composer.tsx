import { IconArrowUp, IconSearch, IconSquare } from '@celados/glaze/icons'
import { brand, colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { BorderBeam } from '~/patterns/effects/border-beam'

const focusRing = `0 0 0 2px ${brand.focusRing}`
const innerRing = `inset 0 0 0 2px color-mix(in oklab, ${colors.foreground} 45%, transparent)`

const s = stylex.create({
	layout: {
		width: 'min(100%, 560px)',
		display: 'flex',
		flexDirection: 'column',
		gap: 48,
	},
	hero: { width: 'min(100%, 380px)', alignSelf: 'center' },
	composer: {
		boxShadow: { default: 'none', ':focus-within': innerRing },
		borderRadius: 20,
		backgroundColor: colors.card,
		padding: 10,
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	textarea: {
		width: '100%',
		minHeight: 38,
		resize: 'none',
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: 'inherit',
		fontSize: 14,
		padding: 2,
		// The composer draws the focus ring through :focus-within.
		outlineStyle: 'none',
	},
	toolbar: { display: 'flex', gap: 8, alignItems: 'center' },
	send: {
		outlineStyle: 'none',
		boxShadow: { default: 'none', ':focus-visible': focusRing },
		marginLeft: 'auto',
		width: 28,
		height: 28,
		display: 'grid',
		placeItems: 'center',
		borderRadius: 999,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
		cursor: 'pointer',
		opacity: { default: 1, ':disabled': 0.45 },
	},
	hint: { fontSize: 12, color: colors.mutedForeground },
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 40,
		flexWrap: 'wrap',
	},
	stop: {
		outlineStyle: 'none',
		boxShadow: { default: 'none', ':focus-visible': focusRing },
		width: 38,
		height: 38,
		borderRadius: 999,
		display: 'grid',
		placeItems: 'center',
		borderWidth: 0,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
		cursor: 'pointer',
	},
	searchWidth: { width: 'min(100%, 320px)' },
	search: {
		boxShadow: { default: 'none', ':focus-within': innerRing },
		display: 'flex',
		gap: 10,
		alignItems: 'center',
		paddingBlock: 10,
		paddingInline: 14,
		borderRadius: 999,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
	},
	input: {
		outlineStyle: 'none',
		minWidth: 0,
		width: '100%',
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: 'inherit',
		fontSize: 14,
	},
})

export default function BorderBeamComposer() {
	const [prompt, setPrompt] = createSignal('')
	const [working, setWorking] = createSignal(true)
	return (
		<div {...stylex.attrs(s.layout)}>
			<div {...stylex.attrs(s.hero)}>
				<BorderBeam active={working()}>
					<form
						{...stylex.attrs(s.composer)}
						onSubmit={(event) => {
							event.preventDefault()
							setWorking(true)
							setPrompt('')
						}}
					>
						<textarea
							aria-label="Prompt"
							placeholder="Build anything…"
							value={prompt()}
							onInput={(event) => setPrompt(event.currentTarget.value)}
							{...stylex.attrs(s.textarea)}
						/>
						<div {...stylex.attrs(s.toolbar)}>
							<span {...stylex.attrs(s.hint)}>
								{working() ? 'Working…' : 'Idle'}
							</span>
							<button
								type="submit"
								aria-label="Send prompt"
								disabled={!prompt().trim()}
								{...stylex.attrs(s.send)}
							>
								<IconArrowUp size={16} />
							</button>
						</div>
					</form>
				</BorderBeam>
			</div>
			<div {...stylex.attrs(s.row)}>
				<BorderBeam variant="compact" active={working()} radius={999}>
					<button
						type="button"
						aria-label={working() ? 'Stop generation' : 'Start generation'}
						onClick={() => setWorking(!working())}
						{...stylex.attrs(s.stop)}
					>
						<IconSquare size={14} fill="currentColor" />
					</button>
				</BorderBeam>
				<div {...stylex.attrs(s.searchWidth)}>
					<BorderBeam variant="line" radius={999}>
						<label {...stylex.attrs(s.search)}>
							<IconSearch size={18} />
							<input
								aria-label="Search"
								placeholder="Search"
								{...stylex.attrs(s.input)}
							/>
						</label>
					</BorderBeam>
				</div>
			</div>
		</div>
	)
}
