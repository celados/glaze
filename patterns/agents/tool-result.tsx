import type { JSX } from '@solidjs/web'

import {
	IconBan,
	IconBraces,
	IconCheck,
	IconChevronDown,
	IconCircleCheck,
	IconCircleX,
	IconCopy,
	IconLoaderCircle,
	IconRotateCcw,
	IconSquareTerminal,
	IconWrench,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'
import {
	children,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	onCleanup,
	Show,
	Switch,
	Match,
	untrack,
} from 'solid-js'

import { ActionSwapRollText } from '../effects/action-swap-roll'
import { AgentCode, type AgentCodeLanguage } from './agent-code'
import { agentStyles as s } from './agents-styles'
import { disclosureTriggerMarker } from './disclosure-marker.stylex'

// Derived from beUI components/agents/tool-result.tsx; see docs/provenance.md.
// A tool call's live output: the tool, title, meta and status on a UI SDK
// Collapsible trigger, the output in a ScrollArea that follows it while it runs
// (`stickToEnd`), and copy and retry buttons under it.
export type ToolResultStatus = 'running' | 'success' | 'error' | 'cancelled'
export type ToolResultKind = 'terminal' | 'request' | 'custom'
export type ToolResultProps = {
	tool: JSX.Element
	title: JSX.Element
	children: JSX.Element
	status?: ToolResultStatus
	kind?: ToolResultKind
	meta?: JSX.Element
	icon?: JSX.Element
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	collapseOnComplete?: boolean
	maxHeight?: number
	copyText?: string
	onCopy?: () => void | Promise<void>
	onRetry?: () => void
	class?: string
	contentClass?: string
}
const labels = {
	running: 'Running',
	success: 'Completed',
	error: 'Failed',
	cancelled: 'Cancelled',
} as const
export function ToolResultOutput(props: {
	children: string
	language?: AgentCodeLanguage
	class?: string
}) {
	return (
		<AgentCode
			code={props.children}
			language={props.language ?? 'bash'}
			class={[stylex.attrs(s.toolOutput).class, props.class]
				.filter(Boolean)
				.join(' ')}
		/>
	)
}
export function ToolResult(props: ToolResultProps) {
	const id = createUniqueId()
	const status = createMemo(() => props.status ?? 'running')
	const running = createMemo(() => status() === 'running')
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? true),
	)
	const open = () => props.open ?? internalOpen()
	let previousRunning = untrack(running)
	const [copied, setCopied] = createSignal(false)
	// Each JSX prop is resolved once: reading it twice (the roll's key and the
	// content) would build it twice and break hydration. Only text animates.
	const title = children(() => props.title)
	const meta = children(() => props.meta)
	const tool = children(() => props.tool)
	const keyOf = (value: unknown) =>
		typeof value === 'string' || typeof value === 'number' ? String(value) : ''
	let timer: number | undefined
	let disposed = false
	onCleanup(() => {
		disposed = true
		clearTimeout(timer)
	})
	const setOpen = (next: boolean) => {
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
	}
	createEffect(
		() => ({
			active: running(),
			collapse: props.collapseOnComplete ?? true,
			controlled: props.open !== undefined,
			notify: props.onOpenChange,
		}),
		(current) => {
			const next = current.active ? true : current.collapse ? false : undefined
			if (previousRunning !== current.active && next !== undefined) {
				if (!current.controlled) setInternalOpen(next)
				current.notify?.(next)
			}
			previousRunning = current.active
		},
	)
	const copy = async () => {
		try {
			if (props.onCopy) await props.onCopy()
			else if (navigator.clipboard && props.copyText !== undefined)
				await navigator.clipboard.writeText(props.copyText)
			else return
			if (disposed) return
			setCopied(true)
			clearTimeout(timer)
			timer = window.setTimeout(() => setCopied(false), 1600)
		} catch {
			/* Preserve the retry action when clipboard permission is denied. */
		}
	}
	return (
		<Collapsible
			open={open()}
			onOpenChange={setOpen}
			data-status={status()}
			aria-busy={running() ? 'true' : 'false'}
			class={[stylex.attrs(s.diffRoot).class, props.class]}
		>
			<CollapsibleTrigger
				id={`${id}-trigger`}
				{...stylex.attrs(disclosureTriggerMarker, s.diffTrigger)}
			>
				<span aria-hidden="true" {...stylex.attrs(s.toolKind)}>
					<Show
						when={props.icon}
						fallback={
							<Switch fallback={<IconWrench size={16} />}>
								<Match when={props.kind === 'terminal'}>
									<IconSquareTerminal size={16} />
								</Match>
								<Match when={props.kind === 'request'}>
									<IconBraces size={16} />
								</Match>
							</Switch>
						}
					>
						{props.icon}
					</Show>
				</span>
				<span {...stylex.attrs(s.toolHeading)}>
					<span {...stylex.attrs(s.toolTitle)}>
						<ActionSwapRollText value={keyOf(title())}>
							{title()}
						</ActionSwapRollText>
					</span>
					<Show when={meta.toArray().length}>
						<span {...stylex.attrs(s.toolMeta)}>
							<ActionSwapRollText value={keyOf(meta())}>
								{meta()}
							</ActionSwapRollText>
						</span>
					</Show>
					<span {...stylex.attrs(s.toolName)}>
						<ActionSwapRollText value={keyOf(tool())}>
							{tool()}
						</ActionSwapRollText>
					</span>
				</span>
				<span
					{...stylex.attrs(
						s.toolStatus,
						running() && s.codeStatusStreaming,
						status() === 'success' && s.diffAddedText,
						status() === 'error' && s.diffRemovedText,
					)}
				>
					<Switch fallback={<IconBan size={12} />}>
						<Match when={running()}>
							<IconLoaderCircle size={12} {...stylex.attrs(s.codeSpinner)} />
						</Match>
						<Match when={status() === 'success'}>
							<IconCircleCheck size={12} />
						</Match>
						<Match when={status() === 'error'}>
							<IconCircleX size={12} />
						</Match>
					</Switch>
					<ActionSwapRollText value={status()}>
						{labels[status()]}
					</ActionSwapRollText>
				</span>
				<IconChevronDown
					aria-hidden="true"
					size={14}
					{...stylex.attrs(s.diffChevron)}
				/>
			</CollapsibleTrigger>
			<CollapsiblePanel
				keepMounted
				role="region"
				aria-labelledby={`${id}-trigger`}
				{...stylex.attrs(s.disclosurePanel)}
			>
				<div {...stylex.attrs(s.diffIndent)}>
					<div {...stylex.attrs(s.diffPanel)}>
						<ScrollArea stickToEnd={running()}>
							<ScrollAreaViewport
								role="log"
								aria-live="polite"
								styles={s.cappedHeight(`${props.maxHeight ?? 220}px`)}
							>
								<ScrollAreaContent
									class={[
										stylex.attrs(s.toolContent).class,
										props.contentClass,
									]}
								>
									{props.children}
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar orientation="vertical" />
						</ScrollArea>
						<Show when={props.copyText || props.onCopy || props.onRetry}>
							<div {...stylex.attrs(s.toolFooter)}>
								<Show when={props.copyText || props.onCopy}>
									<Button
										aria-label={copied() ? 'Copied' : 'Copy result'}
										onClick={copy}
										{...stylex.attrs(s.codeCopy)}
									>
										<Show when={copied()} fallback={<IconCopy size={14} />}>
											<IconCheck size={14} />
										</Show>
									</Button>
								</Show>
								<Show when={props.onRetry}>
									<Button
										aria-label="Run again"
										// One run at a time: retry opens once this one has ended.
										disabled={running()}
										onClick={() => props.onRetry?.()}
										{...stylex.attrs(s.codeCopy)}
									>
										<IconRotateCcw size={14} />
									</Button>
								</Show>
								<span {...stylex.attrs(s.toolFooterLabel)}>
									<ActionSwapRollText value={status()}>
										{labels[status()]}
									</ActionSwapRollText>
								</span>
							</div>
						</Show>
					</div>
				</div>
			</CollapsiblePanel>
		</Collapsible>
	)
}
