// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §5 `Region`
// (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): a dialog opened from code with a
// payload, awaited for the region someone picks.
import {
	createDialogController,
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@celados/glaze/dialog'
import { IconCheck, IconLayers } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { wait } from './shared'

const regionList = [
	{ id: 'iad1', city: 'Washington, D.C.', ms: '18 ms' },
	{ id: 'sfo1', city: 'San Francisco', ms: '64 ms' },
	{ id: 'fra1', city: 'Frankfurt', ms: '97 ms' },
	{ id: 'hnd1', city: 'Tokyo', ms: '152 ms' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		width: '100%',
		maxWidth: 240,
	},
	lead: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	leadIcon: { color: brand.accent },
	city: {
		marginBlock: '8px 0',
		marginInline: 0,
		fontSize: typography.fontSize8,
		lineHeight: 1.05,
		letterSpacing: typography.letterSpacing8,
		color: colors.cardForeground,
	},
	meta: {
		marginBlock: '6px 16px',
		marginInline: 0,
		fontSize: typography.fontSize4,
		lineHeight: 1.35,
		color: colors.mutedForeground,
	},
	options: { display: 'flex', flexDirection: 'column', gap: 6 },
	option: {
		display: 'grid',
		gridTemplateColumns: '40px minmax(0, 1fr) auto 16px',
		alignItems: 'center',
		gap: 12,
		paddingBlock: 10,
		paddingInline: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			':is([data-current])': brand.accent,
		},
		borderRadius: shape.container,
		boxShadow: {
			default: null,
			':is([data-current])': `inset 0 0 0 1px ${brand.accent}`,
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: 'inherit',
		fontFamily: 'inherit',
		textAlign: 'start',
		cursor: 'pointer',
		transitionProperty: 'background-color, border-color',
		transitionDuration: motion.fastDuration,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
		outlineOffset: 2,
	},
	id: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	name: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	ms: {
		fontSize: typography.fontSize3,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	check: {
		visibility: { default: 'hidden', ':is([data-current] *)': 'visible' },
		color: brand.accent,
	},
})

export default function Region() {
	const picker = createDialogController<string, string>()
	const [region, setRegion] = createSignal('fra1')
	const [moving, setMoving] = createSignal<string | null>(null)
	const [open, setOpen] = createSignal(false)
	const current = () => regionList.find((r) => r.id === region())!

	async function move() {
		const { returnValue } = await picker.open({ payload: region() })
		if (!returnValue || returnValue === region()) return
		setMoving(returnValue)
		await wait(1400)
		setRegion(returnValue)
		setMoving(null)
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<p {...stylex.attrs(s.lead)}>
				<IconLayers
					aria-hidden="true"
					size={16}
					{...stylex.attrs(s.leadIcon)}
				/>
				pg-main
			</p>
			<p {...stylex.attrs(s.city)}>
				{moving() ? 'Migrating…' : current().city}
			</p>
			<p {...stylex.attrs(s.meta)}>
				{moving()
					? `Copying to ${moving()}, writes paused`
					: `${current().id} · primary · 2.4 GB`}
			</p>
			<button
				type="button"
				aria-haspopup="dialog"
				disabled={!!moving()}
				{...button({ variant: 'secondary', active: open() })}
				onClick={move}
			>
				Move region…
			</button>
			<Dialog controller={picker} onOpenChange={(next) => setOpen(next)}>
				<DialogBackdrop />
				<DialogContent<string>>
					{(state) => (
						<>
							<DialogTitle>Move pg-main</DialogTitle>
							<DialogDescription>
								Pick the region nearest your traffic.
							</DialogDescription>
							<div {...stylex.attrs(s.options)}>
								<For each={regionList}>
									{(r) => (
										<DialogClose
											value={r.id}
											data-current={r.id === state.payload ? '' : undefined}
											aria-current={r.id === state.payload ? 'true' : undefined}
											render={(props) => (
												<button {...props} {...stylex.attrs(s.option)}>
													<span {...stylex.attrs(s.id)}>{r.id}</span>
													<span {...stylex.attrs(s.name)}>{r.city}</span>
													<span {...stylex.attrs(s.ms)}>{r.ms}</span>
													<IconCheck
														aria-hidden="true"
														size={16}
														{...stylex.attrs(s.check)}
													/>
												</button>
											)}
										/>
									)}
								</For>
							</div>
						</>
					)}
				</DialogContent>
			</Dialog>
		</div>
	)
}
