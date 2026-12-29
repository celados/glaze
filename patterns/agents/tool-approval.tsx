import type { JSX } from '@solidjs/web'

import {
	IconCheck,
	IconChevronDown,
	IconCircleAlert,
	IconLoaderCircle,
	IconShieldCheck,
	IconX,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	Match,
	Show,
	Switch,
	untrack,
} from 'solid-js'

import { attachButtonMotion } from '../shared/button.motion'
import { AgentCode, type AgentCodeLanguage } from './agent-code'
import { agentStyles } from './agents-styles'
import { disclosureTriggerMarker } from './disclosure-marker.stylex'
import { toolApprovalStyles as s } from './tool-approval-styles'

// Derived from beUI components/agents/tool-approval.tsx; see docs/provenance.md.
// A permission request: the tool, a status badge, the parameters behind a
// "View details" UI SDK Collapsible, and Allow once / Always allow / Deny on UI
// SDK Buttons, which leave (a second, trigger-less Collapsible) once the
// request is answered.
export type ToolApprovalStatus =
	| 'pending'
	| 'approving'
	| 'approved'
	| 'denied'
	| 'running'
	| 'complete'
	| 'error'
export type ToolApprovalParameter = {
	id: string
	label: JSX.Element
	value: JSX.Element
}
export type ToolApprovalProps = {
	tool: JSX.Element
	title?: JSX.Element
	description?: JSX.Element
	parameters?: ToolApprovalParameter[]
	status?: ToolApprovalStatus
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	onApprove?: () => void
	onAlwaysAllow?: () => void
	onDeny?: () => void
	class?: string
}
const labels = {
	pending: 'Approval required',
	approving: 'Approving',
	approved: 'Approved',
	denied: 'Denied',
	running: 'Running',
	complete: 'Completed',
	error: 'Failed',
} as const
export function ToolApprovalCode(props: {
	code: string
	language?: AgentCodeLanguage
	class?: string
}) {
	return (
		<AgentCode
			code={props.code}
			language={props.language ?? 'bash'}
			class={[stylex.attrs(s.code).class, props.class]
				.filter(Boolean)
				.join(' ')}
		/>
	)
}
function ApprovalAction(props: {
	children: JSX.Element
	primary?: boolean
	onClick?: () => void
}) {
	const attach = motion<HTMLButtonElement>((element) =>
		attachButtonMotion(element, {
			pressScale: () => 0.97,
			hoverScale: () => 1,
			ripple: () => false,
		}),
	)
	return (
		<Button
			ref={attach}
			onClick={() => props.onClick?.()}
			{...stylex.attrs(s.action, props.primary ? s.primary : s.secondary)}
		>
			{props.children}
		</Button>
	)
}
export function ToolApproval(props: ToolApprovalProps) {
	const id = createUniqueId()
	const status = createMemo(() => props.status ?? 'pending')
	const busy = createMemo(
		() => status() === 'approving' || status() === 'running',
	)
	const pending = createMemo(() => status() === 'pending')
	const success = createMemo(
		() => status() === 'approved' || status() === 'complete',
	)
	const error = createMemo(() => status() === 'error')
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? false),
	)
	const open = () => props.open ?? internalOpen()
	// Whether open is controlled, not its value: the effect below closes the
	// panel, and reading `props.open` itself would feed that write back into it.
	const controlled = createMemo(() => props.open !== undefined)
	let previous = untrack(status)
	let root: HTMLDivElement | undefined
	let actions: HTMLDivElement | undefined
	let detailsTrigger: HTMLButtonElement | undefined
	createEffect(
		() => ({
			status: status(),
			controlled: controlled(),
			notify: props.onOpenChange,
		}),
		(current) => {
			if (previous === 'pending' && current.status !== 'pending') {
				if (!current.controlled) setInternalOpen(false)
				current.notify?.(false)
				// The actions fold away under a keyboard user's focus: hand it to
				// what stays, the details trigger or the card itself.
				if (actions?.contains(document.activeElement))
					(detailsTrigger ?? root)?.focus()
			}
			previous = current.status
		},
	)
	const setOpen = (next: boolean) => {
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
	}
	return (
		<Collapsible
			ref={(element: HTMLDivElement) => {
				root = element
			}}
			tabindex={-1}
			open={open()}
			onOpenChange={setOpen}
			data-status={status()}
			aria-busy={busy() ? 'true' : 'false'}
			class={[stylex.attrs(s.root).class, props.class]}
		>
			<div {...stylex.attrs(s.header)}>
				<span aria-hidden="true" {...stylex.attrs(s.icon, error() && s.error)}>
					<Switch fallback={<IconShieldCheck size={16} />}>
						<Match when={busy()}>
							<IconLoaderCircle
								size={16}
								{...stylex.attrs(agentStyles.codeSpinner)}
							/>
						</Match>
						<Match when={error()}>
							<IconCircleAlert size={16} />
						</Match>
						<Match when={status() === 'denied'}>
							<IconX size={16} />
						</Match>
						<Match when={success()}>
							<IconCheck size={16} />
						</Match>
					</Switch>
				</span>
				<div {...stylex.attrs(s.body)}>
					<div {...stylex.attrs(s.heading)}>
						<div {...stylex.attrs(s.body)}>
							<div {...stylex.attrs(s.title)}>
								{props.title ?? 'Allow this tool to run?'}
							</div>
							<div {...stylex.attrs(s.tool)}>{props.tool}</div>
						</div>
						<span
							{...stylex.attrs(
								s.badge,
								pending()
									? s.pending
									: busy()
										? s.busy
										: success()
											? s.complete
											: s.rejected,
							)}
						>
							{labels[status()]}
						</span>
					</div>
					<Show when={props.description}>
						<p {...stylex.attrs(s.description)}>{props.description}</p>
					</Show>
					<Show when={props.parameters?.length}>
						<CollapsibleTrigger
							ref={(element: HTMLButtonElement) => {
								detailsTrigger = element
							}}
							id={`${id}-trigger`}
							{...stylex.attrs(disclosureTriggerMarker, s.details)}
						>
							View details
							<IconChevronDown
								aria-hidden="true"
								size={14}
								{...stylex.attrs(agentStyles.diffChevron)}
							/>
						</CollapsibleTrigger>
					</Show>
				</div>
			</div>
			<CollapsiblePanel
				keepMounted
				role="region"
				aria-labelledby={`${id}-trigger`}
				{...stylex.attrs(agentStyles.disclosurePanel)}
			>
				<dl {...stylex.attrs(s.parameters)}>
					<For each={props.parameters}>
						{(parameter) => (
							<div {...stylex.attrs(s.parameter)}>
								<dt {...stylex.attrs(s.label)}>{parameter.label}</dt>
								<dd {...stylex.attrs(s.value)}>{parameter.value}</dd>
							</div>
						)}
					</For>
				</dl>
			</CollapsiblePanel>
			<Collapsible open={pending()}>
				<CollapsiblePanel {...stylex.attrs(agentStyles.disclosurePanel)}>
					<div
						ref={(element) => {
							actions = element
						}}
						{...stylex.attrs(s.actions)}
					>
						<ApprovalAction
							primary
							onClick={() => {
								if (pending()) props.onApprove?.()
							}}
						>
							Allow once
						</ApprovalAction>
						<Show when={props.onAlwaysAllow}>
							<ApprovalAction
								onClick={() => {
									if (pending()) props.onAlwaysAllow?.()
								}}
							>
								Always allow
							</ApprovalAction>
						</Show>
						<Button
							onClick={() => {
								if (pending()) props.onDeny?.()
							}}
							{...stylex.attrs(s.action, s.deny)}
						>
							Deny
						</Button>
					</div>
				</CollapsiblePanel>
			</Collapsible>
		</Collapsible>
	)
}
