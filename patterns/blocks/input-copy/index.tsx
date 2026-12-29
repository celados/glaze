import type { JSX } from '@solidjs/web'

import { IconCopy } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { Button as ButtonPrimitive } from '@ui-sdk/solid/button'
import { createEffect, createSignal, omit, onCleanup, Show } from 'solid-js'

import { inputCopyMarker } from './marker.stylex'
import { attachCopySwap, type CopySwap } from './motion'
import { inputCopyStyles as s } from './styles'

export type InputCopyVariant = 'icon' | 'button'
export type InputCopyAlign = 'right' | 'left'
/** What the row shows: the copy glyph, or a result for `timeout` ms. */
export type InputCopyStatus = 'idle' | 'copied' | 'failed'

export type InputCopyProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children' | 'onCopy' | 'ref'
> & {
	/** The text shown in the row and written to the clipboard. */
	value: string
	/**
	 * A label above the value. The button is then named "Copy <label>"; without
	 * one it is "Copy to clipboard".
	 */
	label?: string
	/** Called after a copy succeeded (never after a failed one). */
	onCopy?: () => void
	/** Dims the row and ignores presses. */
	disabled?: boolean
	/**
	 * `icon`: the copy glyph, named by a tooltip. `button`: the glyph and a
	 * visible Copy label, no tooltip.
	 * @default 'icon'
	 */
	variant?: InputCopyVariant
	/**
	 * Which side of the value the copy action sits on.
	 * @default 'right'
	 */
	align?: InputCopyAlign
	/** Pins the row to one density step (36px or 26px); omitted, it follows the size theme. */
	size?: 'default' | 'compact'
	/**
	 * How long, in ms, a result (the check, or the red ×) shows before the row
	 * returns to the copy glyph. A new copy restarts the window.
	 * @default 2000
	 */
	timeout?: number
	/**
	 * Writes the value. The default calls `navigator.clipboard.writeText` and
	 * falls back to `document.execCommand('copy')` where the Clipboard API is
	 * missing or refused (an insecure context, a permissions policy); it rejects
	 * when both fail. Pass your own for another clipboard (a desktop shell's);
	 * a throw or a rejection shows the failed state.
	 */
	write?: (value: string) => Promise<void> | void
	class?: string
	/** StyleX overrides on the root, composed last. */
	styles?: stylex.StyleXStyles
}

// FF's own result glyphs (14px in a 20×16 view box), drawn by the swap motion:
// one path each, `pathLength` 1 so the stroke's dash can draw it.
const CHECK = 'M6 12L10 16L18 8'
const CROSS = 'M9 9L15 15M15 9L9 15'

/**
 * An off-screen textarea and `execCommand('copy')`, for where the async
 * Clipboard API is missing or refused.
 */
function copyViaExecCommand(value: string) {
	const textarea = document.createElement('textarea')
	textarea.value = value
	textarea.setAttribute('readonly', '')
	textarea.style.position = 'fixed'
	textarea.style.opacity = '0'
	// 16px: iOS Safari zooms into a focused field set smaller, and select() can
	// focus this one.
	textarea.style.fontSize = '16px'
	document.body.appendChild(textarea)
	textarea.select()
	// iOS Safari's select() only moves the caret; the explicit range selects the
	// text there, so the copy is not empty.
	textarea.setSelectionRange(0, textarea.value.length)
	let ok = false
	try {
		// oxlint-disable-next-line typescript/no-deprecated -- the only copy left where the Clipboard API is missing or refused (insecure contexts, permissions policy); FF keeps the same fallback
		ok = document.execCommand('copy')
	} catch {
		ok = false
	}
	textarea.remove()
	return ok
}

/** The default `write`: the Clipboard API, then the `execCommand` fallback. */
export async function writeClipboard(value: string) {
	try {
		if (!navigator.clipboard?.writeText)
			throw new Error('The Clipboard API is not available')
		await navigator.clipboard.writeText(value)
	} catch (error) {
		if (!copyViaExecCommand(value)) throw error
	}
}

function ResultGlyph(props: { path: string; fixed: boolean }) {
	return (
		<svg
			width="14"
			height="14"
			viewBox="2 4 20 16"
			fill="none"
			stroke="currentColor"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
			{...stylex.attrs(s.glyph, props.fixed ? s.strokeFixed : s.stroke)}
		>
			<path d={props.path} pathLength="1" stroke-dasharray="1" />
		</svg>
	)
}

/**
 * Fluid Functionalism InputCopy as a pattern: a value that copies on click.
 * The whole row is one button (UI SDK's Button), so the full value reads as
 * the click target; hovering it tints the value and thickens the glyph. The
 * result shows in place for `timeout` ms: a check that draws itself, or a red
 * × when the write fails. The `icon` variant names the action in a tooltip,
 * which turns into "Copied" only if it was already showing when the press
 * began; `button` shows a Copy label that swaps to Copied or Failed.
 */
export function InputCopy(props: InputCopyProps) {
	const rest = omit(
		props,
		'value',
		'label',
		'onCopy',
		'disabled',
		'variant',
		'align',
		'size',
		'timeout',
		'write',
		'class',
		'styles',
	)
	const [status, setStatus] = createSignal<InputCopyStatus>('idle')
	// Re-keys a result, so copying again while it shows plays the swap again.
	const [count, setCount] = createSignal(0)
	const [tooltipOpen, setTooltipOpen] = createSignal(false)
	// Set when a press or the end of a result should not (re)open the tooltip
	// under a resting pointer; leaving the row or its focus re-arms it.
	let tooltipSuppressed = false
	let timer: ReturnType<typeof setTimeout> | undefined
	let disposed = false
	// Only the latest press reports: a slower earlier write that settles after
	// it neither replaces its result nor restarts its timer.
	let latest = 0
	onCleanup(() => {
		disposed = true
		clearTimeout(timer)
	})

	const variant = () => props.variant ?? 'icon'
	const left = () => props.align === 'left'
	const key = () => (status() === 'idle' ? 'idle' : `${status()}-${count()}`)

	const copy = async () => {
		if (props.disabled) return
		const value = props.value
		const write = props.write ?? writeClipboard
		// The tooltip says "Copied" only if it was showing when the press began:
		// a click never summons a tooltip the reader was not reading.
		if (!tooltipOpen()) tooltipSuppressed = true
		const request = ++latest
		let ok = true
		try {
			await write(value)
		} catch {
			ok = false
		}
		if (disposed || request !== latest) return
		setStatus(ok ? 'copied' : 'failed')
		setCount((n) => n + 1)
		if (ok) props.onCopy?.()
		clearTimeout(timer)
		timer = setTimeout(() => {
			setStatus('idle')
			// The result ended under a resting pointer: the tooltip closes and
			// stays shut until the pointer leaves, so it does not reopen as
			// "Copy to clipboard".
			tooltipSuppressed = true
			setTooltipOpen(false)
		}, props.timeout ?? 2000)
	}
	const rearm = () => {
		tooltipSuppressed = false
	}

	// The name follows the state, so the focused button reads the result.
	const name = () => {
		const word =
			status() === 'copied'
				? 'Copied'
				: status() === 'failed'
					? 'Copy failed'
					: props.label
						? 'Copy'
						: 'Copy to clipboard'
		return props.label ? `${word} ${props.label}` : word
	}
	const tooltipText = () =>
		status() === 'copied'
			? 'Copied'
			: status() === 'failed'
				? 'Copy failed'
				: 'Copy to clipboard'

	let swap: CopySwap | undefined
	const action = motion((element: HTMLElement) => {
		swap = attachCopySwap(element)
		return () => {
			swap?.destroy()
			swap = undefined
		}
	})
	let mounted = false
	createEffect(key, (next) => {
		if (mounted)
			swap?.swap({ from: next === 'idle' ? 0.8 : 0.6, draw: next !== 'idle' })
		mounted = true
	})

	const copyGlyph = () => (
		<span {...stylex.attrs(s.glyphBox)}>
			<IconCopy
				size={14}
				strokeWidth={1.5}
				aria-hidden="true"
				{...stylex.attrs(s.glyph, s.stroke)}
			/>
		</span>
	)
	// One state of the action: Solid replaces it on every key, the swap motion
	// plays the change.
	const slot = (current: string) => {
		const result: InputCopyStatus = current.startsWith('copied')
			? 'copied'
			: current.startsWith('failed')
				? 'failed'
				: 'idle'
		const glyph =
			result === 'idle' ? (
				copyGlyph()
			) : (
				<span {...stylex.attrs(s.glyphBox)}>
					<ResultGlyph
						path={result === 'failed' ? CROSS : CHECK}
						fixed={variant() === 'button'}
					/>
				</span>
			)
		return (
			<span {...stylex.attrs(s.slot, result === 'failed' && s.failed)}>
				{glyph}
				<Show when={variant() === 'button'}>
					<span {...stylex.attrs(s.labelGrid)}>
						<span aria-hidden="true" {...stylex.attrs(s.stack, s.ghost)}>
							Copied
						</span>
						<span {...stylex.attrs(s.stack)}>
							{result === 'failed'
								? 'Failed'
								: result === 'copied'
									? 'Copied'
									: 'Copy'}
						</span>
					</span>
				</Show>
			</span>
		)
	}
	const actionPart = () => (
		<span
			ref={action}
			{...stylex.attrs(s.action, props.variant === 'button' && s.actionRow)}
		>
			<Show when={key()} keyed>
				{(current) => slot(current)}
			</Show>
		</span>
	)
	const valuePart = () => (
		<span {...stylex.attrs(s.value, props.align === 'left' && s.inset)}>
			<mark {...stylex.attrs(s.mark)}>{props.value}</mark>
		</span>
	)
	const rowContent = () => (
		<>
			{left() ? actionPart() : valuePart()}
			{left() ? valuePart() : actionPart()}
		</>
	)
	const rowAttrs = () => stylex.attrs(inputCopyMarker, s.row)

	const rootAttrs = () =>
		stylex.attrs(
			props.size && sizes[props.size],
			s.root,
			props.disabled && s.rootDisabled,
			props.styles,
		)
	return (
		<div {...rest} {...rootAttrs()} class={[rootAttrs().class, props.class]}>
			<Show when={props.label}>
				<span {...stylex.attrs(s.label, props.align === 'left' && s.inset)}>
					{props.label}
				</span>
			</Show>
			<Show
				when={variant() === 'icon'}
				fallback={
					<ButtonPrimitive
						onClick={copy}
						disabled={props.disabled}
						aria-label={name()}
						{...rowAttrs()}
					>
						{rowContent()}
					</ButtonPrimitive>
				}
			>
				<Tooltip
					open={tooltipOpen()}
					onOpenChange={(open, details) => {
						if (open && tooltipSuppressed) details.cancel()
						else setTooltipOpen(open)
					}}
					// A press keeps an open tooltip, which then reads the result.
					closeOnPress={false}
					delay={500}
					type="description"
				>
					<TooltipTrigger
						onClick={copy}
						onPointerLeave={rearm}
						onBlur={rearm}
						disabled={props.disabled}
						aria-label={name()}
						render={(trigger) => (
							<ButtonPrimitive {...trigger} {...rowAttrs()}>
								{rowContent()}
							</ButtonPrimitive>
						)}
					/>
					<TooltipContent sideOffset={2}>{tooltipText()}</TooltipContent>
				</Tooltip>
			</Show>
			<span role="status" {...stylex.attrs(s.srOnly)}>
				{status() === 'copied'
					? 'Copied'
					: status() === 'failed'
						? 'Copy failed'
						: ''}
			</span>
		</div>
	)
}
