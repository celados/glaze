import type { JSX } from '@solidjs/web'

import {
	IconCheck,
	IconChevronDown,
	IconCopy,
	IconRotateCcw,
	IconThumbsDown,
	IconThumbsUp,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'
import { Toggle, ToggleGroup } from '@ui-sdk/solid/toggle'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import { attachButtonMotion } from '../shared/button.motion'
import { prose } from './agent-prose'
import { agentStyles as s } from './agents-styles'
import { CitationList, CitationStack, type CitationItem } from './citations'
import { streamingResponseStyles as responseStyles } from './streaming-response-styles'
import {
	attachResponseChevron,
	attachResponseFooter,
} from './streaming-response.motion'

export type StreamingResponseStatus = 'streaming' | 'complete' | 'error'
export type StreamingResponseFeedback = 'up' | 'down' | null

export type StreamingResponseProps = {
	children: JSX.Element
	status?: StreamingResponseStatus
	copyText?: string
	onCopy?: () => void | Promise<void>
	onRetry?: () => void
	sources?: CitationItem[]
	sourcesOpen?: boolean
	defaultSourcesOpen?: boolean
	onSourcesOpenChange?: (open: boolean) => void
	sourceIdPrefix?: string
	feedback?: StreamingResponseFeedback
	defaultFeedback?: StreamingResponseFeedback
	onFeedbackChange?: (feedback: StreamingResponseFeedback) => void
	announce?: boolean
	showActions?: boolean
	class?: string
	contentClassName?: string
	actionsClassName?: string
}

const pressMotion = () =>
	motion<HTMLButtonElement>((element) =>
		attachButtonMotion(element, {
			pressScale: () => 0.9,
			hoverScale: () => 1,
			ripple: () => false,
		}),
	)

function ResponseAction(props: {
	label: string
	active?: boolean
	onClick: () => void | Promise<void>
	children: JSX.Element
}) {
	const attach = pressMotion()
	return (
		<Button
			ref={attach}
			aria-label={props.label}
			title={props.label}
			onClick={() => props.onClick()}
			{...stylex.attrs(
				s.responseAction,
				props.active && s.responseActionActive,
			)}
		>
			{props.children}
		</Button>
	)
}

function FeedbackToggle(props: {
	value: 'up' | 'down'
	label: string
	pressed: boolean
	children: JSX.Element
}) {
	const attach = pressMotion()
	return (
		<Toggle
			ref={attach}
			value={props.value}
			aria-label={props.label}
			title={props.label}
			{...stylex.attrs(
				s.responseAction,
				props.pressed && s.responseActionActive,
			)}
		>
			{props.children}
		</Toggle>
	)
}

function ResponseChevron(props: { open: boolean }) {
	const attach = motion<HTMLSpanElement>(attachResponseChevron)
	return (
		<span
			ref={attach}
			data-open={props.open ? 'true' : 'false'}
			aria-hidden="true"
			{...stylex.attrs(responseStyles.chevron)}
		>
			<IconChevronDown
				aria-hidden="true"
				{...stylex.attrs(responseStyles.chevronGlyph)}
			/>
		</span>
	)
}

/**
 * A streamed assistant answer: prose that announces politely while it arrives
 * (`aria-busy` until done), then an actions footer that fades in: copy and
 * retry (UI SDK Buttons), helpful / not helpful (a single-choice UI SDK
 * ToggleGroup) and the sources, a UI SDK Collapsible whose trigger is the
 * favicon stack and whose panel is the citation list.
 */
export function StreamingResponse(props: StreamingResponseProps) {
	const attachProse = prose('response')
	const baseId = createUniqueId()
	const sourcePrefix = () => props.sourceIdPrefix ?? `response-source-${baseId}`
	const [copied, setCopied] = createSignal(false)
	const [internalFeedback, setInternalFeedback] = createSignal(
		untrack(() => props.defaultFeedback ?? null),
	)
	const [internalSourcesOpen, setInternalSourcesOpen] = createSignal(
		untrack(() => props.defaultSourcesOpen ?? false),
	)
	let copyTimer: number | undefined
	let disposed = false
	onCleanup(() => {
		disposed = true
		clearTimeout(copyTimer)
	})
	// `null` is a controlled value (nothing picked), so only `undefined` falls back.
	const currentFeedback = () =>
		props.feedback !== undefined ? props.feedback : internalFeedback()
	const currentSourcesOpen = () => props.sourcesOpen ?? internalSourcesOpen()
	const streaming = () => (props.status ?? 'streaming') === 'streaming'
	const complete = () => props.status === 'complete'
	const canCopy = () => Boolean(props.copyText || props.onCopy)
	const hasSources = () => Boolean(props.sources?.length)
	const showActions = createMemo(
		() =>
			(props.showActions ?? true) &&
			!streaming() &&
			Boolean(canCopy() || props.onRetry || complete() || hasSources()),
	)
	// A footer present from the first render (a finished answer from history)
	// appears still; one that arrives when streaming ends fades in.
	let hiddenOnce = false
	createEffect(showActions, (shown) => {
		if (!shown) hiddenOnce = true
	})
	const attachFooter = motion<HTMLDivElement>((element) =>
		attachResponseFooter(element, { animateIn: hiddenOnce }),
	)
	const setFeedback = (value: StreamingResponseFeedback) => {
		if (props.feedback === undefined) setInternalFeedback(value)
		props.onFeedbackChange?.(value)
	}
	const setSourcesOpen = (next: boolean) => {
		if (props.sourcesOpen === undefined) setInternalSourcesOpen(next)
		props.onSourcesOpenChange?.(next)
	}
	const handleCopy = async () => {
		try {
			if (props.onCopy) await props.onCopy()
			else if (navigator.clipboard && props.copyText !== undefined)
				await navigator.clipboard.writeText(props.copyText)
			else return
			if (disposed) return
			setCopied(true)
			clearTimeout(copyTimer)
			copyTimer = window.setTimeout(() => setCopied(false), 1600)
		} catch {
			/* A failed clipboard operation must not report success. */
		}
	}
	const root = () => stylex.attrs(s.responseRoot)
	const content = () => stylex.attrs(s.responseContent)
	const row = () => stylex.attrs(s.responseActionRow)

	return (
		<div
			data-status={props.status ?? 'streaming'}
			aria-busy={streaming() ? 'true' : 'false'}
			{...root()}
			class={[root().class, props.class]}
		>
			<div
				aria-live={(props.announce ?? true) ? 'polite' : 'off'}
				ref={attachProse}
				data-agent-prose="response"
				{...content()}
				class={[content().class, props.contentClassName]}
			>
				{props.children}
			</div>
			<Show when={showActions()}>
				<Collapsible
					ref={attachFooter}
					open={currentSourcesOpen()}
					onOpenChange={setSourcesOpen}
					{...stylex.attrs(responseStyles.footer)}
				>
					<div {...row()} class={[row().class, props.actionsClassName]}>
						<Show when={canCopy()}>
							<ResponseAction
								label={copied() ? 'Copied' : 'Copy response'}
								active={copied()}
								onClick={handleCopy}
							>
								<Show
									when={copied()}
									fallback={
										<IconCopy
											aria-hidden="true"
											{...stylex.attrs(s.responseGlyph)}
										/>
									}
								>
									<IconCheck
										aria-hidden="true"
										{...stylex.attrs(s.responseGlyph)}
									/>
								</Show>
							</ResponseAction>
						</Show>
						<Show when={props.onRetry}>
							<ResponseAction
								label="Retry response"
								onClick={() => props.onRetry?.()}
							>
								<IconRotateCcw
									aria-hidden="true"
									{...stylex.attrs(s.responseGlyph)}
								/>
							</ResponseAction>
						</Show>
						<Show when={complete()}>
							<ToggleGroup
								aria-label="Feedback"
								value={currentFeedback() ? [currentFeedback()!] : []}
								onValueChange={(value) =>
									setFeedback((value[0] as 'up' | 'down' | undefined) ?? null)
								}
								{...stylex.attrs(responseStyles.feedback)}
							>
								<FeedbackToggle
									value="up"
									label="Helpful"
									pressed={currentFeedback() === 'up'}
								>
									<IconThumbsUp
										aria-hidden="true"
										{...stylex.attrs(s.responseGlyph)}
									/>
								</FeedbackToggle>
								<FeedbackToggle
									value="down"
									label="Not helpful"
									pressed={currentFeedback() === 'down'}
								>
									<IconThumbsDown
										aria-hidden="true"
										{...stylex.attrs(s.responseGlyph)}
									/>
								</FeedbackToggle>
							</ToggleGroup>
						</Show>
						<Show when={hasSources()}>
							<CollapsibleTrigger
								{...stylex.attrs(
									s.responseSourceButton,
									responseStyles.sourceButton,
								)}
							>
								<CitationStack citations={props.sources ?? []} />
								<span {...stylex.attrs(s.responseSourceCount)}>
									{props.sources?.length}{' '}
									{props.sources?.length === 1 ? 'source' : 'sources'}
								</span>
								<ResponseChevron open={currentSourcesOpen()} />
							</CollapsibleTrigger>
						</Show>
					</div>
					<Show when={hasSources()}>
						<CollapsiblePanel keepMounted {...stylex.attrs(s.disclosurePanel)}>
							<CitationList
								citations={props.sources ?? []}
								idPrefix={sourcePrefix()}
								class={stylex.attrs(responseStyles.sourceList).class}
							/>
						</CollapsiblePanel>
					</Show>
				</Collapsible>
			</Show>
		</div>
	)
}
