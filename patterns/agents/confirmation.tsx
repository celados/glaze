import type { JSX } from '@solidjs/web'

import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
	type BannerProps,
} from '@celados/glaze/banner'
import { IconCheck, IconX } from '@celados/glaze/icons'
import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import { createUniqueId, omit, Show } from 'solid-js'

import { confirmationStyles as s } from './confirmation-styles'

/** Where the question stands: asked, or answered yes or no. */
export type ConfirmationState = 'requested' | 'approved' | 'denied'

/**
 * AI SDK's tool part states (`approval-requested`, `approval-responded`,
 * `output-available`, `output-denied`, ...) as a Confirmation state. A tool
 * that has not asked yet (`input-streaming`, `input-available`) has nothing to
 * show: it returns `undefined`. `approval-responded` carries its answer in the
 * part's `approval.approved`.
 */
export function confirmationStateOf(
	state: string,
	approved?: boolean,
): ConfirmationState | undefined {
	if (state === 'approval-requested') return 'requested'
	if (state === 'output-denied') return 'denied'
	if (state === 'output-available' || state === 'output-error')
		return 'approved'
	if (state === 'approval-responded') return approved ? 'approved' : 'denied'
	return undefined
}

export type ConfirmationProps = Omit<
	BannerProps,
	'children' | 'role' | 'dismissible' | 'onDismiss' | 'dismissLabel' | 'open'
> & {
	/** The question, phrased so Approve and Deny answer it: "Run bun build?". */
	title: JSX.Element
	/** What approving does, or why it is being asked. */
	description?: JSX.Element
	/** `requested` shows the buttons; `approved` and `denied` show the answer. */
	state?: ConfirmationState
	onApprove?: () => void
	onDeny?: () => void
	approveLabel?: string
	denyLabel?: string
	/** Text in place of the buttons once approved. */
	approvedLabel?: string
	/** Text in place of the buttons once denied. */
	deniedLabel?: string
}

/**
 * A tool-approval card: a Banner asking for a yes or a no before something
 * runs (an agent's tool call, a command, a send). Once answered, the buttons
 * give way to the answer in the same slot and the row keeps its height.
 * Adapted from Fluid Functionalism's Confirmation.
 */
export function Confirmation(props: ConfirmationProps) {
	const titleId = createUniqueId(),
		descriptionId = createUniqueId()
	const rest = omit(
		props,
		'title',
		'description',
		'state',
		'onApprove',
		'onDeny',
		'approveLabel',
		'denyLabel',
		'approvedLabel',
		'deniedLabel',
	)
	const state = () => props.state ?? 'requested'
	const approved = () => props.approvedLabel ?? 'Approved'
	const denied = () => props.deniedLabel ?? 'Denied'
	return (
		<Banner
			// A question to answer, not a status to announce: the answer is the announced part.
			role="group"
			aria-labelledby={titleId}
			aria-describedby={props.description != null ? descriptionId : undefined}
			{...rest}
		>
			<BannerTitle id={titleId}>{props.title}</BannerTitle>
			<Show when={props.description != null}>
				<BannerDescription id={descriptionId}>
					{props.description}
				</BannerDescription>
			</Show>
			<BannerActions>
				{/* Mounted from the start, so the answer is a change inside a live
				    region screen readers already watch; the visible answer below is
				    hidden from them, so it is not read twice. */}
				<span role="status" {...toSolid(stylex.props(s.srOnly))}>
					{state() === 'approved'
						? approved()
						: state() === 'denied'
							? denied()
							: ''}
				</span>
				<Show
					when={state() === 'requested'}
					fallback={
						<Show when={state()} keyed>
							{(answer) => (
								<span aria-hidden="true" {...toSolid(stylex.props(s.result))}>
									<Show
										when={answer === 'approved'}
										fallback={<IconX size={14} stroke-width={1.5} />}
									>
										<IconCheck size={14} stroke-width={1.5} />
									</Show>
									{answer === 'approved' ? approved() : denied()}
								</span>
							)}
						</Show>
					}
				>
					{/* Primary first in the markup, for tab order; the Banner places each by variant. */}
					<BannerAction variant="primary" onClick={() => props.onApprove?.()}>
						{props.approveLabel ?? 'Approve'}
					</BannerAction>
					<BannerAction variant="ghost" onClick={() => props.onDeny?.()}>
						{props.denyLabel ?? 'Deny'}
					</BannerAction>
				</Show>
			</BannerActions>
		</Banner>
	)
}
