import * as stylex from '@stylexjs/stylex'
import { createEffect, createMemo, createSignal, Show } from 'solid-js'

import { ActionSwapIcon } from '../../patterns/effects/action-swap'
import { IconMaximize2, IconMinimize2 } from '../../src/components/icons'
import { chatPreviewShellStyles as s } from './chat-app-shell.stylex'
import { ChatAppExample } from './chat-app-usage'
export function ChatAppPreview() {
	const [expanded, setExpanded] = createSignal(false),
		full = createMemo(expanded)
	let container: HTMLDivElement | undefined,
		toggle: HTMLButtonElement | undefined
	createEffect(expanded, (open) => {
		if (!open || !container) return
		const root = container,
			previousOverflow = document.body.style.overflow,
			isolated: {
				element: HTMLElement
				inert: boolean
				ariaHidden: string | null
			}[] = []
		document.body.style.overflow = 'hidden'
		let branch: HTMLElement = root
		while (branch.parentElement) {
			const parent = branch.parentElement
			for (const sibling of Array.from(parent.children)) {
				if (sibling === branch || !(sibling instanceof HTMLElement)) continue
				isolated.push({
					element: sibling,
					inert: sibling.inert,
					ariaHidden: sibling.getAttribute('aria-hidden'),
				})
				sibling.inert = true
				sibling.setAttribute('aria-hidden', 'true')
			}
			if (parent === document.body) break
			branch = parent
		}
		const selector =
			"a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])"
		const key = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault()
				setExpanded(false)
				return
			}
			if (event.key !== 'Tab') return
			const focusable = Array.from(
					root.querySelectorAll<HTMLElement>(selector),
				).filter((element) => !element.inert && element.offsetParent !== null),
				first = focusable[0],
				last = focusable.at(-1)
			if (!first || !last) {
				event.preventDefault()
				root.focus()
			} else if (event.shiftKey && document.activeElement === first) {
				event.preventDefault()
				last.focus()
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault()
				first.focus()
			}
		}
		window.addEventListener('keydown', key)
		const frame = requestAnimationFrame(() =>
			toggle?.focus({ preventScroll: true }),
		)
		return () => {
			cancelAnimationFrame(frame)
			document.body.style.overflow = previousOverflow
			window.removeEventListener('keydown', key)
			for (const item of isolated) {
				item.element.inert = item.inert
				if (item.ariaHidden === null)
					item.element.removeAttribute('aria-hidden')
				else item.element.setAttribute('aria-hidden', item.ariaHidden)
			}
			requestAnimationFrame(
				() => toggle?.isConnected && toggle.focus({ preventScroll: true }),
			)
		}
	})
	return (
		<div
			ref={(element) => {
				container = element
			}}
			role="dialog"
			aria-modal={expanded() ? 'true' : undefined}
			aria-label="Chat app preview"
			tabindex={expanded() ? -1 : undefined}
			{...stylex.attrs(s.root, full() && s.expanded)}
		>
			<button
				ref={(element) => {
					toggle = element
				}}
				type="button"
				onClick={() => setExpanded((value) => !value)}
				aria-label={expanded() ? 'Exit expanded preview' : 'Expand preview'}
				title={expanded() ? 'Exit expanded preview' : 'Expand preview'}
				{...stylex.attrs(s.toggle)}
			>
				<ActionSwapIcon
					value={expanded() ? 'expanded' : 'collapsed'}
					animation="blur"
					class={stylex.attrs(s.iconRoot).class}
				>
					<Show
						when={expanded()}
						fallback={<IconMaximize2 {...stylex.attrs(s.icon)} />}
					>
						<IconMinimize2 {...stylex.attrs(s.icon)} />
					</Show>
				</ActionSwapIcon>
			</button>
			<ChatAppExample expanded={expanded()} />
		</div>
	)
}
