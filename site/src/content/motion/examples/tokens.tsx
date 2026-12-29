import { text } from '@celados/glaze/stylex/text'
import {
	colors,
	font,
	media,
	motion,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const easeOut = 'cubic-bezier(0, 0, 0.2, 1)'

const s = stylex.create({
	list: { display: 'flex', flexDirection: 'column', width: '100%' },
	tier: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		paddingBlock: 24,
		borderTopWidth: { default: 1, ':first-child': 0 },
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	head: { display: 'flex', flexDirection: 'column', gap: 2 },
	code: { fontFamily: font.mono },
	track: {
		display: 'flex',
		alignItems: 'center',
		height: 28,
		paddingInline: 2,
		boxSizing: 'border-box',
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': `0 0 0 1px ${colors.ring}` },
	},
	third: { width: '33.333%' },
	twoThirds: { width: '66.667%' },
	whole: { width: '100%' },
	runner: {
		display: 'block',
		width: 'calc(100% - 24px)',
		transitionProperty: { default: 'transform', [media.reduced]: 'none' },
	},
	end: { transform: 'translateX(100%)' },
	ball: {
		display: 'block',
		width: 24,
		height: 24,
		borderRadius: shape.round,
		backgroundColor: colors.foreground,
	},
	fastIn: {
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	moderateIn: {
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	slowIn: {
		transitionDuration: motion.slowSpringDuration,
		transitionTimingFunction: motion.slowSpringEasing,
	},
	fastOut: {
		transitionDuration: `calc(${motion.fastExit} * 1s)`,
		transitionTimingFunction: easeOut,
	},
	moderateOut: {
		transitionDuration: `calc(${motion.moderateExit} * 1s)`,
		transitionTimingFunction: easeOut,
	},
	slowOut: {
		transitionDuration: `calc(${motion.slowExit} * 1s)`,
		transitionTimingFunction: easeOut,
	},
	chips: { display: 'flex', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
	chip: {
		textDecoration: 'none',
		color: {
			default: colors.mutedForeground,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': colors.foreground,
			},
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
})

type Component = { label: string; slug?: string }

const tiers: {
	name: 'fast' | 'moderate' | 'slow'
	enterMeta: string
	exitMeta: string
	width: stylex.StyleXStyles
	enter: stylex.StyleXStyles
	exit: stylex.StyleXStyles
	/** ms to the spring settling, then to the exit ending. */
	settle: [number, number]
	components: Component[]
}[] = [
	{
		name: 'fast',
		enterMeta: '0.08s',
		exitMeta: '0.06s',
		width: s.third,
		enter: s.fastIn,
		exit: s.fastOut,
		settle: [220, 150],
		components: [
			{ label: 'Fluid hover', slug: 'fluid-hover' },
			{ label: 'Focus rings' },
			{ label: 'Checkbox', slug: 'checkbox' },
			{ label: 'Radio', slug: 'radio' },
			{ label: 'Tooltip', slug: 'tooltip' },
			{ label: 'Table rows', slug: 'table' },
			{ label: 'Card grid', slug: 'card' },
			{ label: 'Slider', slug: 'slider' },
			{ label: 'Select', slug: 'select' },
			{ label: 'Combobox', slug: 'combobox' },
			{ label: 'Command menu', slug: 'command' },
			{ label: 'Color picker', slug: 'color-picker' },
			{ label: 'Date picker', slug: 'date-picker' },
			{ label: 'Accordion', slug: 'accordion' },
		],
	},
	{
		name: 'moderate',
		enterMeta: '0.16s bounce 0',
		exitMeta: '0.12s',
		width: s.twoThirds,
		enter: s.moderateIn,
		exit: s.moderateOut,
		settle: [400, 200],
		components: [
			{ label: 'Menu', slug: 'menu' },
			{ label: 'Tabs indicator', slug: 'tabs' },
			{ label: 'Carousel', slug: 'carousel' },
			{ label: 'Calendar month', slug: 'calendar' },
			{ label: 'Banner dismiss', slug: 'banner' },
			{ label: 'Switch thumb', slug: 'switch' },
			{ label: 'Chat bubbles', slug: 'chat-message' },
			{ label: 'Drawer', slug: 'drawer' },
			{ label: 'Segmented control', slug: 'segmented-control' },
			{ label: 'Reveal (product)', slug: 'reveal' },
		],
	},
	{
		name: 'slow',
		enterMeta: '0.24s bounce 0.12',
		exitMeta: '0.16s',
		width: s.whole,
		enter: s.slowIn,
		exit: s.slowOut,
		settle: [560, 250],
		components: [
			{ label: 'Dialog', slug: 'dialog' },
			{ label: 'Thinking steps', slug: 'thinking-steps' },
			{ label: 'Reveal (landing)', slug: 'reveal' },
		],
	},
]

function Tier(props: (typeof tiers)[number]) {
	// The ball enters right on the spring, then returns left on the exit tween.
	const [atEnd, setAtEnd] = createSignal(false)
	let busy = false
	const fire = () => {
		if (busy) return
		busy = true
		setAtEnd(true)
		setTimeout(() => {
			setAtEnd(false)
			setTimeout(() => (busy = false), props.settle[1])
		}, props.settle[0])
	}
	return (
		<div {...stylex.props(s.tier)}>
			<div {...stylex.props(s.head)}>
				<span {...text({ weight: 'semibold' })}>{props.name}</span>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					→ <code {...stylex.props(s.code)}>fluidSpring.{props.name}</code>{' '}
					{props.enterMeta}
				</span>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					← <code {...stylex.props(s.code)}>fluidSpring.{props.name}.exit</code>{' '}
					{props.exitMeta}
				</span>
			</div>
			<button
				type="button"
				aria-label={`Play ${props.name} enter then exit`}
				onClick={fire}
				{...stylex.props(s.track, props.width)}
			>
				<span
					{...stylex.props(
						s.runner,
						atEnd() ? [s.end, props.enter] : props.exit,
					)}
				>
					<span {...stylex.props(s.ball)} />
				</span>
			</button>
			<div {...stylex.props(s.chips)}>
				<For each={props.components}>
					{(component) =>
						component.slug ? (
							<a href={`/docs/${component.slug}`} {...text({}, s.chip)}>
								{component.label}
							</a>
						) : (
							<span {...text({ tone: 'muted' })}>{component.label}</span>
						)
					}
				</For>
			</div>
		</div>
	)
}

export default function MotionTokens() {
	return (
		<div {...stylex.props(s.list)}>
			<For each={tiers}>{(tier) => <Tier {...tier} />}</For>
		</div>
	)
}
