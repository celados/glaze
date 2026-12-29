// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §6
// `BuildLog` (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): a bottom drawer with two
// snap points and a handle, and a retry that stays pending while it queues.
import {
	Drawer,
	DrawerBackdrop,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerHandle,
	DrawerTitle,
	DrawerTrigger,
} from '@celados/glaze/drawer'
import { IconSquareTerminal } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import { danger, success, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { wait } from './shared'

type Status = 'failed' | 'queued' | 'ready'

const statusLabel: Record<Status, string> = {
	failed: 'Build failed',
	queued: 'Rebuilding',
	ready: 'Live',
}

const logLines = [
	['00:01', 'Cloning acme/payments-gateway'],
	['00:03', 'Restored build cache from build 4820'],
	['00:05', 'Installing 412 packages with pnpm'],
	['00:19', 'Running tsc --build'],
	['00:31', 'src/ledger/settle.ts:88 error TS2322'],
	['00:31', "  Type 'Cents' is not assignable to type 'number'."],
	['00:32', 'Found 1 error in src/ledger/settle.ts'],
	['00:32', 'Command failed with exit code 2'],
	['00:48', 'Build failed. Previous deploy keeps serving.'],
].map(([time, text]) => ({
	time,
	text,
	error: /error|failed|assignable/i.test(text),
}))

const queued = ':is([data-status="queued"])'
const ready = ':is([data-status="ready"])'
const queuedIn = ':is([data-status="queued"] *)'
const readyIn = ':is([data-status="ready"] *)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		width: '100%',
		maxWidth: 240,
	},
	status: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 7,
		height: 26,
		margin: 0,
		paddingInline: 10,
		borderRadius: 999,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		backgroundColor: {
			default: danger.soft,
			[queued]: warning.soft,
			[ready]: success.soft,
		},
		color: {
			default: danger.text,
			[queued]: warning.text,
			[ready]: success.text,
		},
	},
	dot: {
		display: 'inline-block',
		flex: 'none',
		width: 7,
		height: 7,
		borderRadius: '50%',
		backgroundColor: {
			default: danger.primary,
			[queuedIn]: warning.primary,
			[readyIn]: success.primary,
		},
	},
	name: {
		marginBlock: '12px 0',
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
		color: colors.mutedForeground,
	},
	// The larger snap point cannot outgrow the sheet: give it the height.
	sheet: {
		height: 'calc(100dvh - 48px)',
		maxWidth: 620,
		marginInline: 'auto',
		paddingInline: 0,
		paddingBottom: 0,
		gap: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 16,
		paddingBlock: '12px 16px',
		paddingInline: 24,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	// The description pulls itself 12px up into the sheet's 16px gap: keep that gap here.
	headText: { display: 'flex', flexDirection: 'column', gap: 16 },
	scroll: { flex: 1, minHeight: 0 },
	log: {
		margin: 0,
		paddingBlock: '16px 32px',
		paddingInline: 24,
		listStyle: 'none',
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.75,
		color: colors.mutedForeground,
	},
	line: {
		display: 'grid',
		gridTemplateColumns: '44px minmax(0, 1fr)',
		gap: 12,
		whiteSpace: 'pre-wrap',
	},
	error: { color: danger.text },
	time: { color: colors.mutedForeground, opacity: 0.7 },
})

export default function BuildLog() {
	const [status, setStatus] = createSignal<Status>('failed')

	async function retry() {
		await wait(1000)
		setStatus('queued')
		setTimeout(() => setStatus('ready'), 2200)
	}

	return (
		<div {...stylex.props(s.root)}>
			<p data-status={status()} {...stylex.props(s.status)}>
				<span aria-hidden="true" {...stylex.props(s.dot)} />
				{statusLabel[status()]}
			</p>
			<p {...stylex.props(s.name)}>payments-gateway</p>
			<p {...stylex.props(s.meta)}>Build 4821 · 48s</p>
			<Drawer snapPoints={[0.5, 1]} defaultSnapPoint={0.5}>
				<DrawerTrigger
					render={(props) => (
						<button
							{...props}
							{...button({ variant: 'secondary', leadingIcon: true })}
						>
							<IconSquareTerminal
								aria-hidden="true"
								{...buttonStyle().icon()}
							/>
							View log
						</button>
					)}
				/>
				<DrawerBackdrop />
				<DrawerContent styles={s.sheet}>
					<DrawerHandle aria-label="Resize log" />
					<header {...stylex.props(s.head)}>
						<div {...stylex.props(s.headText)}>
							<DrawerTitle>Build 4821</DrawerTitle>
							<DrawerDescription>
								payments-gateway failed after 48s.
							</DrawerDescription>
						</div>
						<DrawerClose
							action={retry}
							disabled={status() !== 'failed'}
							render={(props, state) => (
								<button {...props} {...button({ busyContent: true })}>
									{state.pending ? 'Queuing…' : 'Retry build'}
								</button>
							)}
						/>
					</header>
					<ScrollArea styles={s.scroll}>
						<ScrollAreaViewport role="region" aria-label="Build log">
							<ScrollAreaContent>
								<ol {...stylex.props(s.log)}>
									<For each={logLines}>
										{(line) => (
											<li {...stylex.props(s.line, line.error && s.error)}>
												<span {...stylex.props(s.time)}>{line.time}</span>
												<span>{line.text}</span>
											</li>
										)}
									</For>
								</ol>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				</DrawerContent>
			</Drawer>
		</div>
	)
}
