import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createContext,
	useContext,
	createEffect,
	onCleanup,
	onSettled,
	untrack,
	Show,
	type Element,
} from 'solid-js'

import {
	createSmoothScroll,
	type SmoothScrollApi,
	type SmoothScrollOptions,
} from './motion'
export type { ScrollTarget, ScrollToOptions, SmoothScrollApi } from './motion'
const Context = createContext<SmoothScrollApi | null>(null)
export interface SmoothScrollProps extends SmoothScrollOptions {
	children: Element
	class?: string
	styles?: stylex.StyleXStyles
}
export function SmoothScroll(props: SmoothScrollProps) {
	const settings = () => ({
		root: props.root,
		lerp: props.lerp,
		duration: props.duration,
		orientation: props.orientation,
		wheelMultiplier: props.wheelMultiplier,
		touch: props.touch,
	})
	const controller = createSmoothScroll(untrack(settings))
	createEffect(settings, (options) => {
		controller.update(options)
		if (options.root !== false) controller.attach(document.documentElement)
	})
	onCleanup(controller.dispose)
	return (
		<Context value={controller.api}>
			<Show
				when={props.root !== false}
				fallback={
					<div
						data-smooth-scroll
						class={[stylex.props(props.styles).className, props.class]
							.filter(Boolean)
							.join(' ')}
						style={stylex.props(props.styles).style}
						ref={motion((element) => {
							controller.attach(
								element,
								element.firstElementChild as HTMLElement,
							)
							return () => {}
						})}
					>
						<div>{props.children}</div>
					</div>
				}
			>
				{props.children}
			</Show>
		</Context>
	)
}
export function useSmoothScroll(): SmoothScrollApi {
	const context = useContext(Context)
	if (context) return context
	const fallback = createSmoothScroll({}, true)
	// The no-provider path owns one native subscription for this consumer.
	onSettled(() => {
		fallback.attach(document.documentElement)
	})
	onCleanup(fallback.dispose)
	return fallback.api
}
