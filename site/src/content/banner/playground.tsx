import type { BannerStatus, BannerVariant } from '@celados/glaze/banner'
import type { JSX } from '@solidjs/web'

import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '@celados/glaze/banner'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's banner playground (lib/docs/playgrounds/banner.tsx): the banner's
// variant, status and contrast, then which parts it carries. Inline, it sits
// between skeleton lines; fixed, under the header of a skeleton page.

const rule = `color-mix(in oklab, ${colors.border} 60%, transparent)`

const s = stylex.create({
	frame: { width: '100%', maxWidth: 560 },
	inline: { display: 'flex', flexDirection: 'column', gap: 12 },
	lines: { display: 'flex', flexDirection: 'column', gap: 12 },
	bar: (width: string, height: number) => ({
		width,
		height,
		borderRadius: 9999,
		backgroundColor: colors.muted,
	}),
	page: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		height: 280,
		overflow: 'hidden',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: rule,
		backgroundColor: colors.background,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: 16,
		height: 44,
		flexShrink: 0,
		paddingInline: 16,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: rule,
	},
	nav: { display: 'flex', alignItems: 'center', gap: 12 },
	square: (size: number, radius: number | string) => ({
		width: size,
		height: size,
		borderRadius: radius,
		backgroundColor: colors.muted,
	}),
	end: { marginLeft: 'auto' },
	// It scrolls in a ScrollArea.
	body: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		minHeight: 0,
	},
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	content: { display: 'flex', flexDirection: 'column', gap: 12, padding: 20 },
	// "Show banner" once dismissed: pinned to the bottom center of the stage.
	overlay: {
		position: 'absolute',
		insetInline: 0,
		bottom: 16,
		display: 'flex',
		justifyContent: 'center',
	},
})

const COPY: Record<
	BannerStatus,
	{
		title: string
		description: string
		primary: string
		secondary: string
		ghost: string
	}
> = {
	default: {
		title: 'Banner is new in Glaze',
		description:
			'5 statuses, 2 contrasts and a dismiss that collapses its height.',
		primary: 'Read the docs',
		secondary: 'Changelog',
		ghost: 'Not now',
	},
	info: {
		title: 'The registry has new components',
		description: 'Run the install command again to pull the latest versions.',
		primary: 'Copy command',
		secondary: "What's new",
		ghost: 'Later',
	},
	success: {
		title: 'Glaze is installed',
		description: 'Button, Card and Dialog are ready to import.',
		primary: 'Open the docs',
		secondary: 'Add more',
		ghost: 'Share',
	},
	warning: {
		title: 'Inter is missing its opsz axis',
		description:
			'Labels shift when their weight changes. Import @fontsource-variable/inter/opsz.css once.',
		primary: 'Show the fix',
		secondary: 'Read the guide',
		ghost: 'Ignore',
	},
	error: {
		title: "Couldn't reach the registry",
		description: "bun couldn't fetch @celados/glaze from npm.celados.com.",
		primary: 'Retry',
		secondary: 'Status page',
		ghost: 'Report issue',
	},
}

const ROWS = [92, 84, 88, 60, 95, 78, 86, 70, 50, 90, 82, 94, 66, 88, 74, 58]

function Lines(props: { widths: number[] }) {
	return (
		<div aria-hidden="true" {...stylex.attrs(s.lines)}>
			<For each={props.widths}>
				{(width) => <span {...stylex.attrs(s.bar(`${width}%`, 16))} />}
			</For>
		</div>
	)
}

/** A skeleton page: a header, the banner right under it, content that scrolls. */
function MockPage(props: { children: JSX.Element }) {
	return (
		<div {...stylex.attrs(s.page)}>
			<div aria-hidden="true" {...stylex.attrs(s.header)}>
				<span {...stylex.attrs(s.square(20, 6))} />
				<span {...stylex.attrs(s.nav)}>
					<span {...stylex.attrs(s.bar('40px', 10))} />
					<span {...stylex.attrs(s.bar('48px', 10))} />
					<span {...stylex.attrs(s.bar('36px', 10))} />
				</span>
				<span {...stylex.attrs(s.square(24, '50%'), s.end)} />
			</div>
			{props.children}
			<ScrollArea styles={s.body}>
				<ScrollAreaViewport styles={s.fill}>
					<ScrollAreaContent>
						<div aria-hidden="true" {...stylex.attrs(s.content)}>
							<span {...stylex.attrs(s.bar('33.333%', 12))} />
							<For each={ROWS}>
								{(width) => <span {...stylex.attrs(s.bar(`${width}%`, 10))} />}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</div>
	)
}

function BannerPlayground(props: { values: PlaygroundValues }) {
	const [open, setOpen] = createSignal(true)
	const status = () => props.values.status as BannerStatus
	const copy = () => COPY[status()]
	const banner = () => (
		<Banner
			variant={props.values.variant as BannerVariant}
			status={status()}
			contrast={props.values.contrast === 'high' ? 'high' : 'low'}
			dismissible={props.values.dismissible === true}
			open={open()}
			onDismiss={() => setOpen(false)}
		>
			<BannerTitle>{copy().title}</BannerTitle>
			<Show when={props.values.description}>
				<BannerDescription>{copy().description}</BannerDescription>
			</Show>
			<Show
				when={
					props.values.primary || props.values.secondary || props.values.ghost
				}
			>
				<BannerActions>
					<Show when={props.values.primary}>
						<BannerAction variant="primary">{copy().primary}</BannerAction>
					</Show>
					<Show when={props.values.secondary}>
						<BannerAction>{copy().secondary}</BannerAction>
					</Show>
					<Show when={props.values.ghost}>
						<BannerAction variant="ghost">{copy().ghost}</BannerAction>
					</Show>
				</BannerActions>
			</Show>
		</Banner>
	)
	return (
		<>
			<div {...stylex.attrs(s.frame)}>
				<Show
					when={props.values.variant === 'fixed'}
					fallback={
						<div {...stylex.attrs(s.inline)}>
							<Lines widths={[45]} />
							{banner()}
							<Lines widths={[85, 60]} />
						</div>
					}
				>
					<MockPage>{banner()}</MockPage>
				</Show>
			</div>
			<Show when={!open()}>
				<div {...stylex.attrs(s.overlay)}>
					<button
						type="button"
						onClick={() => setOpen(true)}
						{...button({ variant: 'ghost', size: 'compact' })}
					>
						Show banner
					</button>
				</div>
			</Show>
		</>
	)
}

function code(values: PlaygroundValues) {
	const copy = COPY[values.status as BannerStatus]
	const attrs = [
		...(values.variant !== 'inline' ? [`variant="${values.variant}"`] : []),
		...(values.status !== 'default' ? [`status="${values.status}"`] : []),
		...(values.contrast !== 'low' ? [`contrast="${values.contrast}"`] : []),
		...(values.dismissible ? ['dismissible'] : []),
	]
	const lines = [`\t<BannerTitle>${copy.title}</BannerTitle>`]
	if (values.description)
		lines.push(
			`\t<BannerDescription>\n\t\t${copy.description}\n\t</BannerDescription>`,
		)
	if (values.primary || values.secondary || values.ghost) {
		lines.push('\t<BannerActions>')
		if (values.primary)
			lines.push(
				`\t\t<BannerAction variant="primary">${copy.primary}</BannerAction>`,
			)
		if (values.secondary)
			lines.push(`\t\t<BannerAction>${copy.secondary}</BannerAction>`)
		if (values.ghost)
			lines.push(
				`\t\t<BannerAction variant="ghost">${copy.ghost}</BannerAction>`,
			)
		lines.push('\t</BannerActions>')
	}
	return `import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '@celados/glaze/banner'

<Banner${attrs.length ? ` ${attrs.join(' ')}` : ''}>
${lines.join('\n')}
</Banner>`
}

export default {
	Component: BannerPlayground,
	controls: [
		{
			key: 'variant',
			label: 'Variant',
			section: 'Banner',
			options: [
				{ value: 'inline', label: 'Inline' },
				{ value: 'fixed', label: 'Fixed' },
			],
		},
		{
			key: 'status',
			label: 'Status',
			options: [
				{ value: 'default', label: 'Default' },
				{ value: 'info', label: 'Info' },
				{ value: 'success', label: 'Success' },
				{ value: 'warning', label: 'Warning' },
				{ value: 'error', label: 'Error' },
			],
		},
		{
			key: 'contrast',
			label: 'Contrast',
			options: [
				{ value: 'low', label: 'Low' },
				{ value: 'high', label: 'High' },
			],
		},
		{
			key: 'description',
			label: 'Description',
			section: 'Content',
			toggle: true,
		},
		{ key: 'primary', label: 'Primary action', toggle: true },
		{ key: 'secondary', label: 'Secondary action', toggle: true },
		{ key: 'ghost', label: 'Ghost action', toggle: true },
		{ key: 'dismissible', label: 'Dismissible', toggle: true },
	],
	initial: {
		variant: 'inline',
		status: 'success',
		contrast: 'low',
		description: true,
		primary: true,
		secondary: true,
		ghost: false,
		dismissible: true,
	},
	code,
	replay: true,
	stage: { minHeight: 340 },
} satisfies Playground
