import type { JSX } from '@solidjs/web'

import {
	IconBookOpenText,
	IconChevronDown,
	IconExternalLink,
	IconGlobe,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createSignal,
	createUniqueId,
	For,
	Show,
	untrack,
} from 'solid-js'

import { AgentDisclosure } from './agent-disclosure'
import { agentStyles } from './agents-styles'
import { citationStyles as s } from './citations-styles'
import { getFaviconUrl } from './favicon'
import { attachListPresence } from './list-presence.motion'
export type CitationItem = {
	id: string
	title: JSX.Element
	domain?: JSX.Element
	url?: string
}
export type CitationsProps = {
	citations: CitationItem[]
	title?: JSX.Element
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	idPrefix?: string
	class?: string
}
export type CitationProps = {
	citationId: string
	index: number
	idPrefix: string
	class?: string
}
export type CitationListProps = {
	citations: CitationItem[]
	idPrefix?: string
	class?: string
}
export type CitationStackProps = {
	citations: CitationItem[]
	limit?: number
	class?: string
}
function targetId(prefix: string, citationId: string) {
	return `${prefix}-${citationId.replace(/[^a-zA-Z0-9_-]/g, '-')}`
}
export function Citation(props: CitationProps) {
	return (
		<a
			href={`#${targetId(props.idPrefix, props.citationId)}`}
			aria-label={`View citation ${props.index}`}
			class={[stylex.props(s.inline).class, props.class]}
		>
			{props.index}
		</a>
	)
}
export function CitationFavicon(props: { url?: string; class?: string }) {
	const [failed, setFailed] = createSignal<string | null>(null)
	const source = () => (props.url ? getFaviconUrl(props.url) : null)
	const src = () => (source() !== failed() ? source() : null)
	let image: HTMLImageElement | undefined
	createEffect(
		() => src(),
		(current) => {
			if (!image || !current) return
			let cancelled = false
			// Decode covers cached failures that occurred before the ref/event handler attached.
			void image.decode().catch(() => {
				if (!cancelled) setFailed(current)
			})
			return () => {
				cancelled = true
			}
		},
	)
	return (
		<span
			aria-hidden="true"
			class={[stylex.props(s.favicon).class, props.class]}
		>
			<Show when={src()} fallback={<IconGlobe aria-hidden="true" size={14} />}>
				<img
					ref={image}
					src={src() ?? undefined}
					alt=""
					width={16}
					height={16}
					referrerpolicy="no-referrer"
					{...stylex.props(s.image)}
				/>
			</Show>
		</span>
	)
}
export function CitationStack(props: CitationStackProps) {
	return (
		<span aria-hidden="true" class={[stylex.props(s.stack).class, props.class]}>
			<For each={props.citations.slice(0, props.limit ?? 3)}>
				{(citation) => (
					<CitationFavicon
						url={citation.url}
						class={stylex.props(s.stackedFavicon).class}
					/>
				)}
			</For>
		</span>
	)
}
function CitationBody(props: { citation: CitationItem; index: number }) {
	return (
		<>
			<CitationFavicon url={props.citation.url} />
			<span {...stylex.props(s.body)}>
				<span {...stylex.props(s.title)}>{props.citation.title}</span>
				<Show when={props.citation.domain}>
					<span {...stylex.props(s.domain)}>{props.citation.domain}</span>
				</Show>
			</span>
			<span {...stylex.props(s.tail)}>
				<span {...stylex.props(s.index)}>{props.index}</span>
				<Show when={props.citation.url}>
					<IconExternalLink
						aria-hidden="true"
						size={14}
						{...stylex.props(s.external)}
					/>
				</Show>
			</span>
		</>
	)
}
export function CitationList(props: CitationListProps) {
	const id = createUniqueId()
	const prefix = () => props.idPrefix ?? `citation-list-${id}`
	const attach = motion<HTMLDivElement>(attachListPresence)
	return (
		<div ref={attach} class={[stylex.props(s.list).class, props.class]}>
			<For each={props.citations}>
				{(citation, index) => (
					<div>
						<Show
							when={citation.url}
							fallback={
								<div
									id={targetId(prefix(), citation.id)}
									{...stylex.props(s.row)}
								>
									<CitationBody citation={citation} index={index() + 1} />
								</div>
							}
						>
							<a
								id={targetId(prefix(), citation.id)}
								href={citation.url}
								target="_blank"
								rel="noreferrer noopener"
								{...stylex.props(s.row)}
							>
								<CitationBody citation={citation} index={index() + 1} />
							</a>
						</Show>
					</div>
				)}
			</For>
		</div>
	)
}
export function Citations(props: CitationsProps) {
	const id = createUniqueId()
	const prefix = () => props.idPrefix ?? `citation-${id}`
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? false),
	)
	const open = () => props.open ?? internalOpen()
	const toggle = () => {
		const next = !open()
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
	}
	return (
		<div class={[stylex.props(s.root).class, props.class]}>
			<button
				type="button"
				aria-expanded={open() ? 'true' : 'false'}
				aria-controls={`${id}-content`}
				onClick={toggle}
				{...stylex.props(s.trigger)}
			>
				<IconBookOpenText aria-hidden="true" size={16} />
				<span {...stylex.props(s.label)}>{props.title ?? 'Sources'}</span>
				<span {...stylex.props(s.count)}>{props.citations.length}</span>
				<IconChevronDown
					aria-hidden="true"
					size={14}
					{...stylex.props(
						agentStyles.diffChevron,
						open() && agentStyles.diffChevronOpen,
					)}
				/>
			</button>
			<AgentDisclosure id={`${id}-content`} open={open()}>
				<CitationList
					citations={props.citations}
					idPrefix={prefix()}
					class={stylex.props(s.listSpacing).class}
				/>
			</AgentDisclosure>
		</div>
	)
}
