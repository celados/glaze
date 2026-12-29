import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '@celados/glaze/banner'
import { button } from '@celados/glaze/stylex/button'
import { skeleton } from '@celados/glaze/stylex/skeleton'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		gap: 12,
		width: '100%',
		maxWidth: 560,
	},
	line: { height: 16 },
	short: { width: '45%' },
	medium: { width: '60%' },
	again: { alignSelf: 'center' },
})

export default function BannerDismiss() {
	const [open, setOpen] = createSignal(true)
	return (
		<div {...stylex.props(s.column)}>
			<span
				aria-hidden="true"
				{...skeleton({ shape: 'line' }, s.line, s.short)}
			/>
			<Banner
				status="success"
				dismissible
				open={open()}
				onDismiss={() => setOpen(false)}
			>
				<BannerTitle>Your workspace is ready</BannerTitle>
				<BannerDescription>
					Invite your team, or import projects from another tool.
				</BannerDescription>
				<BannerActions>
					<BannerAction variant="primary">Invite team</BannerAction>
					<BannerAction>Import</BannerAction>
				</BannerActions>
			</Banner>
			<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.line)} />
			<span
				aria-hidden="true"
				{...skeleton({ shape: 'line' }, s.line, s.medium)}
			/>
			<button
				type="button"
				disabled={open()}
				{...button({ variant: 'ghost', size: 'compact' }, s.again)}
				onClick={() => setOpen(true)}
			>
				Show banner
			</button>
		</div>
	)
}
