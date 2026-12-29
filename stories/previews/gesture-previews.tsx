import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createSignal, createEffect, onCleanup, For } from 'solid-js'

import {
	ShaderBackground,
	type ShaderBackgroundProps,
} from '../../patterns/effects/shader-background'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../src/components/tabs'
import {
	PullToRefreshPreview,
	WheelPickerPreview,
} from './gesture-input-previews'
import {
	CylinderCarouselPreview,
	SmoothScrollPreview,
	ScrollProgressPreview,
	ParallaxPreview,
	ScrollToPreview,
	ScrollRevealPreview,
} from './gesture-other-previews'
import { gesturePreviewStyles as s } from './gesture-preview.stylex'
import { SHADER_PRESETS } from './shader-presets'

// The gesture and scroll effects' story previews, restored from 0b602f58^
// stories/previews/gesture-previews.tsx. The shader presets are Glaze Tabs:
// each tab's panel is that preset's canvas.
export function ShaderBackgroundPreview() {
	const media = matchMedia('(prefers-reduced-motion: reduce)')
	const [active, setActive] = createSignal(SHADER_PRESETS[0].id),
		[paused, setPaused] = createSignal(false),
		[reduced, setReduced] = createSignal(media.matches)
	const sync = () => setReduced(media.matches)
	media.addEventListener('change', sync)
	onCleanup(() => media.removeEventListener('change', sync))
	createEffect(
		() => paused() || reduced(),
		(pause) => {
			if (pause) return
			const timer = setInterval(
				() =>
					setActive(
						(value) =>
							SHADER_PRESETS[
								(SHADER_PRESETS.findIndex((v) => v.id === value) + 1) %
									SHADER_PRESETS.length
							].id,
					),
				2400,
			)
			return () => clearInterval(timer)
		},
	)
	return (
		<div
			{...stylex.props(s.shader)}
			onMouseEnter={() => setPaused(true)}
			onMouseLeave={() => setPaused(false)}
			onFocusIn={() => setPaused(true)}
			onFocusOut={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null))
					setPaused(false)
			}}
		>
			<Tabs
				value={active()}
				onValueChange={(value) => value && setActive(value)}
			>
				<For each={SHADER_PRESETS}>
					{(preset) => (
						<TabsPanel value={preset.id} styles={s.canvasFrame}>
							<ShaderBackground
								{...({
									variant: preset.value,
									...preset.props,
								} as ShaderBackgroundProps)}
								styles={s.absolute}
							/>
						</TabsPanel>
					)}
				</For>
				<div {...stylex.props(s.tabList)}>
					<TabsList aria-label="Shader preset">
						<For each={SHADER_PRESETS}>
							{(preset) => <TabsTab value={preset.id} label={preset.label} />}
						</For>
					</TabsList>
				</div>
			</Tabs>
		</div>
	)
}
export const gestureCandidatePreviews = {
	'pull-to-refresh': PullToRefreshPreview,
	'wheel-picker': WheelPickerPreview,
	'shader-background': ShaderBackgroundPreview,
	'cylinder-carousel': CylinderCarouselPreview,
	'smooth-scroll': SmoothScrollPreview,
	'scroll-progress': ScrollProgressPreview,
	parallax: ParallaxPreview,
	'scroll-to': ScrollToPreview,
	'scroll-reveal': ScrollRevealPreview,
}

export function GesturePreview(props: {
	id: keyof typeof gestureCandidatePreviews
}) {
	const Preview = dynamic(() => gestureCandidatePreviews[props.id])
	return <Preview />
}
