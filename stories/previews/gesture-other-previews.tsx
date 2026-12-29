import * as stylex from '@stylexjs/stylex'
import { motionValue, scroll } from 'motion'
import { For, createSignal } from 'solid-js'

import { CylinderCarousel } from '../../patterns/effects/cylinder-carousel'
import {
	Parallax,
	ScrollProgress,
	ScrollReveal,
	ScrollTo,
} from '../../patterns/effects/scroll-effects'
import {
	ShaderBackground,
	type ShaderBackgroundProps,
} from '../../patterns/effects/shader-background'
import {
	SmoothScroll,
	useSmoothScroll,
} from '../../patterns/effects/smooth-scroll'
import { Button } from '../../src/components/button'
import { IconArrowUp } from '../../src/components/icons'
import { motion } from '../../src/components/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '../../src/components/segmented-control'
import { CYLINDER_SLIDES } from './cylinder-presets'
import { demoStyles as s } from './gesture-demo.stylex'

// The scroll and carousel effects (patterns/effects) on demo surfaces,
// restored from 0b602f58^ stories/previews/gesture-other-previews.tsx. The
// demo boxes scroll with the bar hidden, as they did: the scroll position is
// what the effects themselves show.
export function CylinderCarouselPreview() {
	const [variant, setVariant] = createSignal<'concave' | 'convex'>('concave')
	return (
		<div {...stylex.attrs(s.cylinder)}>
			<SegmentedControl<'concave' | 'convex'>
				aria-label="Curve"
				value={variant()}
				onValueChange={(next) => next && setVariant(next)}
			>
				<SegmentedControlItem value="concave" label="Concave" />
				<SegmentedControlItem value="convex" label="Convex" />
			</SegmentedControl>
			<div {...stylex.attrs(s.cylinderFrame)}>
				<CylinderCarousel variant={variant()} itemSize={230} height={310}>
					<For each={CYLINDER_SLIDES}>
						{(slide) => (
							<div {...stylex.attrs(s.ball)}>
								<ShaderBackground
									{...({
										variant: slide.variant,
										...slide.props,
									} as ShaderBackgroundProps)}
								/>
							</div>
						)}
					</For>
				</CylinderCarousel>
			</div>
			<p {...stylex.attrs(s.hint)}>Drag, scroll or use arrow keys to roll</p>
		</div>
	)
}
function Sections(props: { count: number }) {
	return (
		<div {...stylex.attrs(s.sections)}>
			<For each={Array.from({ length: props.count }, (_, i) => i + 1)}>
				{(n) => <div {...stylex.attrs(s.section)}>Section {n}</div>}
			</For>
		</div>
	)
}
function ScrollTopButton() {
	const api = useSmoothScroll()
	return (
		<Button
			aria-label="Scroll to top"
			variant="secondary"
			leadingIcon={IconArrowUp}
			onClick={() => api.scrollTo(0)}
			styles={s.scrollTop}
		/>
	)
}
export function SmoothScrollPreview() {
	return (
		<SmoothScroll root={false} styles={[s.scrollBox, s.h64]}>
			<Sections count={16} />
			<ScrollTopButton />
		</SmoothScroll>
	)
}
export function ScrollProgressPreview() {
	const progress = motionValue(0)
	return (
		<div {...stylex.attrs(s.scrollFrame, s.hideOverflow)}>
			<ScrollProgress progress={progress} fixed={false} height={3} />
			<div {...stylex.attrs(s.circleProgress)}>
				<ScrollProgress variant="circle" progress={progress} size={36} />
			</div>
			<ScrollArea styles={s.innerScroll}>
				<ScrollAreaViewport
					ref={motion((element) => {
						const stop = scroll((value: number) => progress.set(value), {
							container: element,
						})
						return () => {
							stop()
							progress.destroy()
						}
					})}
				>
					<ScrollAreaContent>
						<Sections count={18} />
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar orientation="vertical" />
			</ScrollArea>
		</div>
	)
}
export function ParallaxPreview() {
	let container: HTMLDivElement | null = null
	return (
		<ScrollArea styles={[s.scrollFrame, s.parallaxBox]}>
			<ScrollAreaViewport
				ref={(el: HTMLDivElement) => {
					container = el
				}}
			>
				<ScrollAreaContent>
					<div {...stylex.attrs(s.scrollSpace)}>Scroll down ↓</div>
					<div {...stylex.attrs(s.scene)}>
						<Parallax
							container={() => container}
							speed={-0.6}
							styles={s.sceneBackground}
						>
							<img
								src="https://picsum.photos/seed/beui-parallax/800/600"
								alt=""
								{...stylex.attrs(s.image)}
							/>
						</Parallax>
						<Parallax
							container={() => container}
							speed={0.5}
							styles={s.sceneLabel}
						>
							<span {...stylex.attrs(s.label)}>Parallax</span>
						</Parallax>
						<Parallax
							container={() => container}
							speed={0.9}
							styles={s.sceneAvatar}
						>
							<img
								src="https://picsum.photos/seed/beui-avatar/120/120"
								alt=""
								{...stylex.attrs(s.avatar)}
							/>
						</Parallax>
					</div>
					<div {...stylex.attrs(s.scrollSpace)}>↑ Scroll up</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="vertical" />
		</ScrollArea>
	)
}
export function ScrollToPreview() {
	const sections = [
		{ id: 'sec-intro', label: 'Intro' },
		{ id: 'sec-features', label: 'Features' },
		{ id: 'sec-pricing', label: 'Pricing' },
		{ id: 'sec-faq', label: 'FAQ' },
	]
	return (
		<SmoothScroll root={false} styles={[s.scrollBox, s.h80]}>
			<nav {...stylex.attrs(s.scrollNav)}>
				<For each={sections}>
					{(section) => (
						<ScrollTo to={`#${section.id}`} offset={-48} styles={s.scrollLink}>
							{section.label}
						</ScrollTo>
					)}
				</For>
			</nav>
			<For each={sections}>
				{(section) => (
					<section id={section.id} {...stylex.attrs(s.scrollSection)}>
						{section.label}
					</section>
				)}
			</For>
		</SmoothScroll>
	)
}
export function ScrollRevealPreview() {
	let container: HTMLDivElement | null = null
	const labels = [
		'Spring slide',
		'Blur in',
		'Staggered by delay',
		'Reveal once',
	]
	return (
		<ScrollArea styles={[s.scrollFrame, s.h80]}>
			<ScrollAreaViewport
				ref={(el: HTMLDivElement) => {
					container = el
				}}
			>
				<ScrollAreaContent>
					<div {...stylex.attrs(s.revealList)}>
						<div {...stylex.attrs(s.centerText)}>Scroll ↓</div>
						<For each={labels}>
							{(label, index) => (
								<ScrollReveal
									root={() => container}
									once={false}
									delay={index() * 0.05}
									styles={s.revealCard}
								>
									{label}
								</ScrollReveal>
							)}
						</For>
						<div {...stylex.attrs(s.centerText)}>End</div>
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="vertical" />
		</ScrollArea>
	)
}
