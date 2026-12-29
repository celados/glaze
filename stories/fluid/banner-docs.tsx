import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, Show } from 'solid-js'

import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '../../src/components/banner'
import { IconBell } from '../../src/components/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import {
	bannerDocsCopyByStatus,
	bannerDocsDefaults,
	bannerDocsFrame,
	bannerDocsFrames,
	bannerDocsMockHeights,
	bannerDocsMockRows,
	bannerDocsSkeleton,
	bannerDocsStatuses,
	bannerDocsStatusLabels,
	type BannerDocsArgs,
} from '../../verification/fluid/docs-data/banner'

// The sections of the FF Banner docs page (app/docs/banner/page.tsx).
// "Playground" is lib/docs/playgrounds/banner.tsx's `preview`, driven by the
// story's args; the others mirror the page's JSX. The reference cases render
// the same (the removed FF reference app's docs/banner.tsx).

const s = stylex.create({
	page: { display: 'flex', flexDirection: 'column', gap: 12 },
	lines: { display: 'flex', flexDirection: 'column', gap: 12 },
	line: { height: 16, borderRadius: 9999, backgroundColor: colors.muted },
	showAgain: { display: 'flex', justifyContent: 'center', marginTop: 24 },
	statuses: {
		display: 'grid',
		gridTemplateColumns: '1fr 1fr',
		columnGap: 12,
		rowGap: 20,
		width: '100%',
	},
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
	columnLabel: {
		paddingInline: 4,
		fontSize: size.caption,
		color: colors.mutedForeground,
	},
	actions: { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' },
	// MockPage: a skeleton page for the fixed banner (a header, the banner right
	// under it, page content that scrolls on its own below both).
	mock: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		overflow: 'hidden',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
		backgroundColor: colors.background,
		boxSizing: 'border-box',
	},
	mockHeader: {
		display: 'flex',
		alignItems: 'center',
		gap: 16,
		height: 44,
		flexShrink: 0,
		paddingInline: 16,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
		boxSizing: 'border-box',
	},
	mockLogo: {
		width: 20,
		height: 20,
		borderRadius: 6,
		backgroundColor: colors.muted,
	},
	mockNav: { display: 'flex', alignItems: 'center', gap: 12 },
	mockPill: { height: 10, borderRadius: 9999, backgroundColor: colors.muted },
	mockAvatar: {
		width: 24,
		height: 24,
		marginLeft: 'auto',
		borderRadius: 9999,
		backgroundColor: colors.muted,
	},
	mockBody: { minHeight: 0, flex: '1 1 0%' },
	mockContent: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 20,
	},
	mockTitle: {
		height: 12,
		width: '33.333333%',
		borderRadius: 9999,
		backgroundColor: colors.muted,
	},
	mockRow: { height: 10, borderRadius: 9999, backgroundColor: colors.muted },
})

function frame(width: number) {
	return `width: ${width}px`
}

function SkeletonLines(props: { widths: readonly number[] }) {
	return (
		<div aria-hidden="true" {...stylex.attrs(s.lines)}>
			<For each={props.widths}>
				{(width) => (
					<div {...stylex.attrs(s.line)} style={`width: ${width}%`} />
				)}
			</For>
		</div>
	)
}

/** FF's `MockPage`: a skeleton page around a fixed banner. */
function MockPage(props: { height: number; children: JSX.Element }) {
	return (
		<div {...stylex.attrs(s.mock)} style={`height: ${props.height}px`}>
			<div aria-hidden="true" {...stylex.attrs(s.mockHeader)}>
				<div {...stylex.attrs(s.mockLogo)} />
				<div {...stylex.attrs(s.mockNav)}>
					<div {...stylex.attrs(s.mockPill)} style="width: 40px" />
					<div {...stylex.attrs(s.mockPill)} style="width: 48px" />
					<div {...stylex.attrs(s.mockPill)} style="width: 36px" />
				</div>
				<div {...stylex.attrs(s.mockAvatar)} />
			</div>
			{props.children}
			<ScrollArea styles={s.mockBody}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<div aria-hidden="true" {...stylex.attrs(s.mockContent)}>
							<div {...stylex.attrs(s.mockTitle)} />
							<For each={bannerDocsMockRows}>
								{(width) => (
									<div
										{...stylex.attrs(s.mockRow)}
										style={`width: ${width}%`}
									/>
								)}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</div>
	)
}

export const bannerPlaygroundArgs: BannerDocsArgs = { ...bannerDocsDefaults }

export const bannerPlaygroundArgTypes = {
	variant: { control: 'select', options: ['inline', 'fixed'] },
	status: { control: 'select', options: bannerDocsStatuses },
	contrast: { control: 'select', options: ['low', 'high'] },
} as const

export function BannerPlayground(props: BannerDocsArgs) {
	const [open, setOpen] = createSignal(true)
	// FF's Dismissible switch brings a dismissed banner back.
	createEffect(
		() => props.dismissible,
		() => {
			setOpen(true)
		},
	)
	const copy = () => bannerDocsCopyByStatus[props.status]
	const banner = () => (
		<Banner
			variant={props.variant}
			status={props.status}
			contrast={props.contrast}
			dismissible={props.dismissible}
			open={open()}
			onDismiss={() => setOpen(false)}
		>
			<BannerTitle>{copy().title}</BannerTitle>
			<Show when={props.description}>
				<BannerDescription>{copy().description}</BannerDescription>
			</Show>
			<Show when={props.primary || props.secondary || props.ghost}>
				<BannerActions>
					<Show when={props.primary}>
						<BannerAction variant="primary">{copy().primary}</BannerAction>
					</Show>
					<Show when={props.secondary}>
						<BannerAction>{copy().secondary}</BannerAction>
					</Show>
					<Show when={props.ghost}>
						<BannerAction variant="ghost">{copy().ghost}</BannerAction>
					</Show>
				</BannerActions>
			</Show>
		</Banner>
	)
	return (
		<div style={frame(bannerDocsFrame.width)} data-docs-frame>
			<Show
				when={props.variant === 'fixed'}
				fallback={
					<div {...stylex.attrs(s.page)}>
						<SkeletonLines widths={bannerDocsSkeleton.above} />
						{banner()}
						<SkeletonLines widths={bannerDocsSkeleton.below} />
					</div>
				}
			>
				<MockPage height={bannerDocsMockHeights.playground}>
					{banner()}
				</MockPage>
			</Show>
			{/* A dismissed banner leaves a way back (FF pins it under the preview). */}
			<Show when={!open()}>
				<div {...stylex.attrs(s.showAgain)}>
					<button
						type="button"
						onClick={() => setOpen(true)}
						{...button({ variant: 'ghost', size: 'compact' })}
					>
						Show banner
					</button>
				</div>
			</Show>
		</div>
	)
}

export function BannerStatusesExample() {
	return (
		<div style={frame(bannerDocsFrames.statuses)} data-docs-frame>
			<div {...stylex.attrs(s.statuses)}>
				<For each={['low', 'high'] as const}>
					{(contrast) => (
						<div {...stylex.attrs(s.column)}>
							<span {...stylex.attrs(s.columnLabel)}>
								{contrast === 'low' ? 'Low contrast' : 'High contrast'}
							</span>
							<For each={bannerDocsStatuses}>
								{(status) => (
									<Banner status={status} contrast={contrast}>
										<BannerTitle>{bannerDocsStatusLabels[status]}</BannerTitle>
									</Banner>
								)}
							</For>
						</div>
					)}
				</For>
			</div>
		</div>
	)
}

export function BannerActionsExample() {
	return (
		<div style={frame(bannerDocsFrames.actions)} data-docs-frame>
			<div {...stylex.attrs(s.actions)}>
				<Banner status="info">
					<BannerTitle>Enjoying Fluid Functionalism?</BannerTitle>
					<BannerActions>
						<BannerAction variant="primary">Star on GitHub</BannerAction>
						<BannerAction>Share</BannerAction>
						<BannerAction variant="ghost">Later</BannerAction>
					</BannerActions>
				</Banner>
				<Banner status="info">
					<BannerTitle>The registry has new components</BannerTitle>
					<BannerDescription>
						Run the install command again to pull the latest versions.
					</BannerDescription>
					<BannerActions>
						<BannerAction variant="primary">Copy command</BannerAction>
						<BannerAction>What's new</BannerAction>
						<BannerAction variant="ghost">Later</BannerAction>
					</BannerActions>
				</Banner>
			</div>
		</div>
	)
}

export function BannerFixedExample() {
	return (
		<div style={frame(bannerDocsFrames.fixed)} data-docs-frame>
			<MockPage height={bannerDocsMockHeights.fixed}>
				<Banner variant="fixed" status="warning" dismissible>
					<BannerTitle>Registry maintenance tonight at 22:00 UTC</BannerTitle>
					<BannerActions>
						<BannerAction>Details</BannerAction>
					</BannerActions>
				</Banner>
			</MockPage>
		</div>
	)
}

export function BannerCustomIconExample() {
	return (
		<div style={frame(bannerDocsFrames.icon)} data-docs-frame>
			<Banner icon={IconBell}>
				<BannerTitle>3 new components since your last visit</BannerTitle>
			</Banner>
		</div>
	)
}
