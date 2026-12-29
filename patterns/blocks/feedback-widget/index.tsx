import type { JSX } from '@solidjs/web'

import { Button } from '@celados/glaze/button'
import { IconCircleAlert, IconMessageSquare, IconX } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '@ui-sdk/solid/popover'
import { createSignal, For, onCleanup } from 'solid-js'

import { StatefulButton } from '../../effects/stateful-button'
import { feedbackTriggerMarker } from './markers.stylex'
import { attachFeedback } from './motion'
import { feedbackStyles as s } from './styles'

// beUI's feedback widget (components/motion/feedback-widget.tsx) on UI SDK: a
// corner button whose shell grows into a feedback panel. UI SDK's Popover owns
// opening, Escape and outside press (refused while sending), and focus: into
// the message on open, back to the button on close. The panel renders inline
// in the shell, which clips it while it grows; its enter and exit are CSS on
// `data-starting-style` / `data-ending-style`, the shell and the views are
// motion.ts. The draft lives in a signal, so it survives the panel's views.
export type FeedbackData = { message: string }
export type FeedbackWidgetProps = {
	onSubmit?: (feedback: FeedbackData) => void | Promise<void>
	position?: 'bottom-right' | 'bottom-left'
	title?: string
	placeholder?: string
	icon?: JSX.Element
	class?: string
}
export function FeedbackWidget(props: FeedbackWidgetProps) {
	const [status, setStatus] = createSignal<
			'idle' | 'open' | 'sending' | 'sent' | 'error'
		>('idle'),
		[message, setMessage] = createSignal('')
	const open = () => status() !== 'idle',
		busy = () => status() === 'sending',
		view = () =>
			status() === 'sent' ? 'sent' : status() === 'error' ? 'error' : 'form'
	let textarea: HTMLTextAreaElement | undefined,
		trigger: HTMLButtonElement | undefined,
		retry: HTMLButtonElement | undefined,
		alive = true,
		generation = 0,
		closeTimer: ReturnType<typeof setTimeout> | undefined
	const close = () => {
		if (busy()) return
		generation++
		clearTimeout(closeTimer)
		setStatus('idle')
		setMessage('')
	}
	onCleanup(() => {
		alive = false
		generation++
		clearTimeout(closeTimer)
	})
	const submit = async () => {
		if (busy() || !message().trim()) return
		const current = ++generation
		setStatus('sending')
		try {
			await props.onSubmit?.({ message: message().trim() })
			if (!alive || generation !== current) return
			setStatus('sent')
			closeTimer = setTimeout(() => {
				// Sending disabled the focused button, so focus fell to the page,
				// where UI SDK's return to the trigger does not reach: send it back.
				const lost =
					!document.activeElement || document.activeElement === document.body
				close()
				// After the close renders: the open button is hidden.
				if (lost) requestAnimationFrame(() => trigger?.focus())
			}, 1600)
		} catch {
			if (!alive || generation !== current) return
			setStatus('error')
			// Sending hid the form, so focus fell to the page: hand it to the
			// retry once the error view shows, unless the user moved it away.
			requestAnimationFrame(() => {
				const here = document.activeElement
				if (
					!here ||
					here === document.body ||
					retry?.closest('[data-feedback-shell]')?.contains(here)
				)
					retry?.focus()
			})
		}
	}
	const attach = motion(attachFeedback),
		left = () => props.position === 'bottom-left',
		rootAttrs = () => stylex.attrs(s.root, left() && s.left)
	return (
		<Popover
			open={open()}
			onOpenChange={(next) => {
				if (next) setStatus('open')
				else close()
			}}
			dismissible={!busy()}
		>
			<div
				ref={attach}
				data-open={open() ? 'true' : 'false'}
				data-view={view()}
				data-position={props.position ?? 'bottom-right'}
				{...rootAttrs()}
				class={[rootAttrs().class, props.class]}
			>
				<div
					data-feedback-shell
					{...stylex.attrs(s.shell, left() && s.shellLeft)}
				>
					<PopoverTrigger
						ref={(element) => (trigger = element as HTMLButtonElement)}
						data-feedback-trigger
						aria-label={props.title ?? 'Help us improve'}
						{...stylex.attrs(
							s.trigger,
							left() && s.triggerLeft,
							feedbackTriggerMarker,
						)}
					>
						<span {...stylex.attrs(s.triggerGlyph)}>
							{props.icon ?? <IconMessageSquare {...stylex.attrs(s.glyph)} />}
						</span>
					</PopoverTrigger>
					<PopoverContent
						inline
						initialFocus={() => textarea}
						data-feedback-content
						aria-label={props.title ?? 'Help us improve'}
						{...stylex.attrs(s.content, left() && s.contentLeft)}
					>
						<div data-feedback-view="form" {...stylex.attrs(s.view)}>
							<div {...stylex.attrs(s.formCard)}>
								<div {...stylex.attrs(s.header)}>
									<PopoverTitle {...stylex.attrs(s.title)}>
										{props.title ?? 'Help us improve'}
									</PopoverTitle>
									<button
										type="button"
										onClick={close}
										disabled={busy()}
										aria-label="Close"
										{...stylex.attrs(s.close)}
									>
										<IconX {...stylex.attrs(s.closeGlyph)} />
									</button>
								</div>
								<textarea
									ref={(element) => {
										textarea = element ?? undefined
									}}
									value={message()}
									onInput={(event) => setMessage(event.currentTarget.value)}
									placeholder={
										props.placeholder ?? 'Share an idea or report a bug'
									}
									aria-label={
										props.placeholder ?? 'Share an idea or report a bug'
									}
									disabled={busy()}
									rows={3}
									{...stylex.attrs(s.textarea)}
								/>
							</div>
							<div {...stylex.attrs(s.buttons)}>
								<Button
									variant="secondary"
									label="Cancel"
									onClick={close}
									disabled={busy()}
									styles={s.cancel}
								/>
								<StatefulButton
									onClick={submit}
									disabled={busy() || !message().trim()}
									state={busy() ? 'loading' : 'idle'}
									loadingText="Sending"
									styles={s.submit}
								>
									Submit
								</StatefulButton>
							</div>
						</div>
						<div data-feedback-view="error" {...stylex.attrs(s.view)}>
							<div
								role={status() === 'error' ? 'alert' : undefined}
								{...stylex.attrs(s.error)}
							>
								<div {...stylex.attrs(s.errorIcon)}>
									<IconCircleAlert {...stylex.attrs(s.glyph)} />
								</div>
								<h3 {...stylex.attrs(s.title, s.errorTitle)}>
									Something went wrong
								</h3>
								<p {...stylex.attrs(s.body, s.errorBody)}>
									We couldn't send your feedback. Please try again.
								</p>
								<Button
									size="compact"
									label="Try again"
									ref={(element) => (retry = element as HTMLButtonElement)}
									onClick={submit}
									styles={s.retry}
								/>
							</div>
						</div>
						<div data-feedback-view="sent" {...stylex.attrs(s.view)}>
							<div {...stylex.attrs(s.sent)}>
								<div {...stylex.attrs(s.successWrap)}>
									<For each={[0, 1, 2, 3, 4, 5, 6, 7]}>
										{(index) => (
											<span
												data-feedback-sprinkle
												{...stylex.attrs(
													s.sprinkle,
													index % 2 === 1 && s.accentSprinkle,
												)}
											/>
										)}
									</For>
									<div data-feedback-success {...stylex.attrs(s.successCircle)}>
										<svg
											viewBox="0 0 24 24"
											fill="none"
											{...stylex.attrs(s.glyph)}
										>
											<path
												pathLength="1"
												d="M5 12.5l4.5 4.5L19 7.5"
												stroke="currentColor"
												stroke-width="2.5"
												stroke-linecap="round"
												stroke-linejoin="round"
											/>
										</svg>
									</div>
								</div>
								<h3 {...stylex.attrs(s.title)}>Thanks!</h3>
								<p {...stylex.attrs(s.body)}>
									Your feedback helps us build something better.
								</p>
							</div>
						</div>
					</PopoverContent>
				</div>
			</div>
		</Popover>
	)
}
