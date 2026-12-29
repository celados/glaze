import type { JSX } from '@solidjs/web'

import { IconCheck, IconCircleAlert, IconRotateCcw } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { children, createEffect, createMemo, Show } from 'solid-js'

import { ActionSwapRollText } from '../effects/action-swap-roll'
import { attachButtonMotion } from '../shared/button.motion'
import { createReducedMotion } from '../shared/media-query'
import { imageGenerationStyles as s } from './image-generation-styles'
import { attachDitherField } from './image-generation.motion'
export type ImageGenerationStatus =
	| 'queued'
	| 'generating'
	| 'refining'
	| 'complete'
	| 'error'
export type ImageGenerationProps = {
	children?: JSX.Element
	status?: ImageGenerationStatus
	label?: string
	prompt?: string
	resolution?: string
	aspectRatio?: JSX.CSSProperties['aspect-ratio']
	size?: 'compact' | 'fluid'
	interactive?: boolean
	statusText?: string
	showStatus?: boolean
	onRetry?: () => void
	class?: string
	mediaClass?: string
	statusClass?: string
}
const labels = {
	queued: 'Waiting to generate',
	generating: 'Generating image',
	refining: 'Refining details',
	complete: 'Image ready',
	error: 'Generation failed',
} as const
export function ImageGeneration(props: ImageGenerationProps) {
	const status = createMemo(() => props.status ?? 'generating')
	const active = createMemo(() =>
		['queued', 'generating', 'refining'].includes(status()),
	)
	const statusText = () => props.statusText ?? labels[status()]
	// Resolved once: reading `props.children` twice would build the media twice.
	const content = children(() => props.children)
	const reduce = createReducedMotion()
	let canvas: HTMLCanvasElement | undefined
	createEffect(
		() => ({
			interactive: props.interactive ?? true,
			reduce: reduce(),
			active: active(),
		}),
		(current) => {
			if (!canvas || !current.active) return
			return attachDitherField(canvas, current)
		},
	)
	const media = motion<HTMLDivElement>((element) => {
		const classes = (stylex.attrs(s.mediaChild).class ?? '')
			.split(' ')
			.filter(Boolean)
		const children = new Set<Element>()
		const apply = () => {
			for (const node of element.querySelectorAll(':scope > *, img')) {
				node.classList.add(...classes)
				children.add(node)
			}
		}
		apply()
		// Custom media has the same fill contract as upstream's direct-child/img selector.
		const observer = new MutationObserver(apply)
		observer.observe(element, { childList: true, subtree: true })
		return () => {
			observer.disconnect()
			for (const child of children) child.classList.remove(...classes)
		}
	})
	const retry = motion<HTMLButtonElement>((element) =>
		attachButtonMotion(element, {
			pressScale: () => 0.96,
			hoverScale: () => 1,
			ripple: () => false,
		}),
	)
	return (
		<div
			data-status={status()}
			aria-busy={active() ? 'true' : 'false'}
			class={[stylex.attrs(s.root).class, props.class]}
		>
			<div
				{...stylex.attrs(
					s.root,
					(props.size ?? 'compact') === 'compact' && s.compact,
				)}
			>
				<div
					role="img"
					aria-label={
						props.label ??
						(props.prompt ? `${statusText()}: ${props.prompt}` : statusText())
					}
					{...stylex.attrs(
						s.frame,
						s.ratio(String(props.aspectRatio ?? '1 / 1')),
					)}
				>
					<div
						ref={media}
						aria-hidden={content.toArray().length ? undefined : 'true'}
						class={[
							stylex.attrs(
								s.media,
								status() === 'queued' && s.queued,
								status() === 'generating' && s.generating,
								status() === 'refining' && s.refining,
								status() === 'complete' && s.complete,
								status() === 'error' && s.error,
							).class,
							props.mediaClass,
						]}
					>
						{content()}
					</div>
					<div
						aria-hidden="true"
						{...stylex.attrs(
							s.overlay,
							status() === 'refining' && s.overlayRefining,
							!active() && s.overlayHidden,
						)}
					>
						<canvas ref={canvas} {...stylex.attrs(s.canvas)} />
					</div>
					<Show when={props.resolution ?? '1024 × 1024'}>
						<span {...stylex.attrs(s.resolution)}>
							{props.resolution ?? '1024 × 1024'}
						</span>
					</Show>
				</div>
				<Show when={(props.showStatus ?? true) || props.prompt}>
					<div {...stylex.attrs(s.caption)}>
						<Show when={props.showStatus ?? true}>
							<div
								aria-live="polite"
								class={[
									stylex.attrs(s.status, status() === 'error' && s.statusError)
										.class,
									props.statusClass,
								]}
							>
								<Show
									when={active()}
									fallback={
										<Show
											when={status() === 'complete'}
											fallback={
												<IconCircleAlert aria-hidden="true" size={14} />
											}
										>
											<IconCheck aria-hidden="true" size={14} />
										</Show>
									}
								>
									<span aria-hidden="true" {...stylex.attrs(s.mark)}>
										<span {...stylex.attrs(s.dot)} />
										<span {...stylex.attrs(s.dot, s.dim)} />
										<span {...stylex.attrs(s.dot, s.dim)} />
										<span {...stylex.attrs(s.dot)} />
									</span>
								</Show>
								<ActionSwapRollText value={statusText()}>
									{statusText()}
								</ActionSwapRollText>
							</div>
						</Show>
						<Show when={props.prompt}>
							<p {...stylex.attrs(s.prompt)}>“{props.prompt}”</p>
						</Show>
					</div>
				</Show>
				<Show when={status() === 'error' && props.onRetry}>
					<Button
						ref={retry}
						onClick={() => props.onRetry?.()}
						{...stylex.attrs(s.retry)}
					>
						<IconRotateCcw aria-hidden="true" size={16} />
						Try again
					</Button>
				</Show>
			</div>
		</div>
	)
}
