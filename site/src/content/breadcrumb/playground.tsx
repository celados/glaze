import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	IconChevronRight,
	IconFileText,
	IconFolder,
	IconGlobe,
	IconHome,
	IconImage,
	IconMoreHorizontal,
	IconPalette,
} from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { createSignal, flush, For, onSettled, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's breadcrumb playground (lib/docs/playgrounds/breadcrumb.tsx): one trail
// driven by every state the breadcrumb has: how many steps, icons, a step
// that opens a menu, a collapsed middle (in a menu or expanding in place), the
// separator, and a long middle step that stops at its cap. Glaze's menus open
// on a press (UI SDK's Menu trigger has no hover opening), so FF's "Open menus
// on hover" is not here and the ellipsis always names what it hides.

const s = stylex.create({
	// A bounded block: the edge the trail collapses and truncates against.
	frame: { width: '100%', maxWidth: 448, minWidth: 0 },
	list: { justifyContent: 'center' },
})

/** Links before the page, in order; the trail takes the first `steps - 1`. */
const LINKS: { label: string; icon: IconComponent; name: string }[] = [
	{ label: 'Home', icon: IconHome, name: 'IconHome' },
	{ label: 'Projects', icon: IconFolder, name: 'IconFolder' },
	{ label: 'Website', icon: IconGlobe, name: 'IconGlobe' },
	{ label: 'Design', icon: IconPalette, name: 'IconPalette' },
	{ label: 'Assets', icon: IconImage, name: 'IconImage' },
]
const SIBLINGS = ['Drafts', 'Published', 'Archive']
const PAGE = 'Roadmap.md'
const LONG_STEP = 'Quarterly roadmap for the website redesign and launch, 2026'

/** A link's path: the steps after Home up to it. */
const pathOf = (links: { label: string }[], index: number) =>
	index === 0
		? '/'
		: `/${links
				.slice(1, index + 1)
				.map((step) => step.label.toLowerCase().replace(/\W+/g, '-'))
				.join('/')}`

const hiddenLabel = (n: number) => `${n} hidden ${n === 1 ? 'step' : 'steps'}`

/**
 * The links the trail shows and how many hide behind the ellipsis (links 1 to
 * `hidden`); the first link and the page always stay. `always` hides the
 * whole middle of a trail with at least 4 links, `overflow` what the demo
 * measured, an expanded trail nothing.
 */
function layout(values: PlaygroundValues, measured: number, expanded: boolean) {
	const steps = Number(values.steps)
	const links = LINKS.slice(0, steps - 1).map((link) => ({ ...link }))
	// The menu step is the last link before the page, named by its menu.
	const menuAt =
		values.dropdown === true && links.length >= 2 ? links.length - 1 : -1
	if (menuAt >= 0) links[menuAt]!.label = SIBLINGS[Number(values.sibling ?? 0)]!
	if (values.long === true && links.length >= 2) links[1]!.label = LONG_STEP
	let hidden = 0
	if (!expanded) {
		if (values.collapse === 'always' && links.length >= 4)
			hidden = links.length - 2
		if (values.collapse === 'overflow')
			hidden = Math.min(measured, Math.max(0, links.length - 2))
	}
	// The demo lists the labels: strings keep their identity between layouts.
	return { links, labels: links.map((link) => link.label), menuAt, hidden }
}

function BreadcrumbPlayground(props: {
	values: PlaygroundValues
	report: (values: PlaygroundValues) => void
}) {
	const [sibling, setSibling] = createSignal(0)
	// Every control reshapes the trail: a new shape is a new trail, folded
	// back up and measured afresh (FF folds an expanded middle on any change).
	const shape = () =>
		[
			props.values.steps,
			props.values.collapse,
			props.values.reveal,
			props.values.separator,
			props.values.icons,
			props.values.dropdown,
			props.values.long,
		].join('-')
	const choose = (index: number) => {
		setSibling(index)
		props.report({ sibling: String(index) })
	}
	return (
		<div {...stylex.props(s.frame)}>
			<Show when={shape()} keyed>
				{(_shape) => (
					<Trail
						values={{ ...props.values, sibling: String(sibling()) }}
						sibling={sibling()}
						onSibling={choose}
						report={props.report}
					/>
				)}
			</Show>
		</div>
	)
}

function Trail(props: {
	values: PlaygroundValues
	sibling: number
	onSibling: (index: number) => void
	report: (values: PlaygroundValues) => void
}) {
	const b = breadcrumb()
	const [expanded, setExpanded] = createSignal(false)
	const [measured, setMeasured] = createSignal(0)
	const trail = () => layout(props.values, measured(), expanded())
	const icons = () => props.values.icons === true
	const slash = () => props.values.separator === 'slash'
	const hiddenSteps = () =>
		trail()
			.links.slice(1, 1 + trail().hidden)
			.map((link) => link.label)
	let list!: HTMLOListElement
	// "When it overflows": hide middle steps, from the second on, while the
	// page crumb would be cut or the trail is wider than its block. The text
	// is measured as a range: an ellipsis can take a fraction of a pixel that
	// scrollWidth rounds away.
	const cut = () => {
		if (list.scrollWidth > list.clientWidth + 1) return true
		const page = list.querySelector<HTMLElement>(
			'[aria-current="page"] > span:not([aria-hidden])',
		)
		if (!page) return false
		const text = document.createRange()
		text.selectNodeContents(page)
		return (
			text.getBoundingClientRect().width >
			page.getBoundingClientRect().width + 0.1
		)
	}
	const fit = () => {
		if (props.values.collapse !== 'overflow' || expanded()) return
		// A hidden preview (the Code tab is open) has nothing to measure.
		if (list.clientWidth === 0) return
		setMeasured(0)
		flush()
		const most = Math.max(0, trail().links.length - 2)
		while (cut() && measured() < most) {
			setMeasured(measured() + 1)
			flush()
		}
		props.report({ measured: String(measured()) })
	}
	onSettled(() => {
		props.report({ measured: '0', expanded: false })
		const observer = new ResizeObserver(fit)
		observer.observe(list)
		// Widths change again once the web font arrives.
		void document.fonts.ready.then(fit)
		return () => observer.disconnect()
	})
	const expand = () => {
		setExpanded(true)
		props.report({ expanded: true })
	}
	const hover = motion((element: HTMLOListElement) =>
		attachFluidHover(element, {
			rows: 'li > :is(a, button)',
			axis: 'x',
			highlight: b.highlight(),
		}),
	)
	const separator = () => (
		<Show
			when={slash()}
			fallback={<IconChevronRight aria-hidden="true" {...b.separator()} />}
		>
			<span aria-hidden="true" {...b.separator()}>
				/
			</span>
		</Show>
	)
	const glyph = (Icon: IconComponent) => (
		<Show when={icons()}>
			<Icon aria-hidden="true" {...b.icon()} />
		</Show>
	)
	return (
		<nav aria-label="Breadcrumb" {...b.root()}>
			<ol
				ref={(el) => {
					list = el
					hover(el)
				}}
				{...b.list(s.list)}
			>
				<For each={trail().labels}>
					{(label, i) => (
						<Show
							when={i() < 1 || i() > trail().hidden}
							fallback={
								<Show when={i() === 1}>
									<li {...b.item()}>
										<Show
											when={props.values.reveal === 'menu'}
											fallback={
												<button
													type="button"
													aria-label="Show full path"
													onClick={expand}
													{...b.link()}
												>
													<IconMoreHorizontal
														aria-hidden="true"
														{...b.ellipsis()}
													/>
													{separator()}
												</button>
											}
										>
											<Menu>
												<Tooltip>
													<TooltipTrigger
														render={(tip) => (
															<MenuTrigger
																{...tip}
																aria-label={`Show ${hiddenLabel(trail().hidden)}`}
																{...b.link()}
															>
																<IconMoreHorizontal
																	aria-hidden="true"
																	{...b.ellipsis()}
																/>
																{separator()}
															</MenuTrigger>
														)}
													/>
													<TooltipContent side="bottom">
														{hiddenLabel(trail().hidden)}
													</TooltipContent>
												</Tooltip>
												<MenuContent>
													<For each={hiddenSteps()}>
														{(step) => <MenuItem value={step} label={step} />}
													</For>
												</MenuContent>
											</Menu>
										</Show>
									</li>
								</Show>
							}
						>
							<li {...b.item()}>
								<Show
									when={i() === trail().menuAt}
									fallback={
										<a
											href={pathOf(trail().links, i())}
											aria-label={icons() && i() === 0 ? label : undefined}
											{...b.link()}
										>
											{glyph(LINKS[i()]!.icon)}
											<Show when={!(icons() && i() === 0)}>
												<span {...b.label()}>{label}</span>
											</Show>
											{separator()}
										</a>
									}
								>
									<Menu>
										<MenuTrigger {...b.link()}>
											{glyph(LINKS[i()]!.icon)}
											<span {...b.label()}>{label}</span>
											{separator()}
										</MenuTrigger>
										<MenuContent>
											<MenuRadioGroup
												value={SIBLINGS[props.sibling]!}
												onValueChange={(next) =>
													props.onSibling(SIBLINGS.indexOf(next))
												}
											>
												<For each={SIBLINGS}>
													{(label) => (
														<MenuRadioItem value={label} label={label} />
													)}
												</For>
											</MenuRadioGroup>
										</MenuContent>
									</Menu>
								</Show>
							</li>
						</Show>
					)}
				</For>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						{glyph(IconFileText)}
						<span {...b.label()}>{PAGE}</span>
						{separator()}
					</span>
				</li>
			</ol>
		</nav>
	)
}

function code(values: PlaygroundValues) {
	const expanded = values.expanded === true
	const { links, menuAt, hidden } = layout(
		values,
		Number(values.measured ?? 0),
		expanded,
	)
	const icons = values.icons === true
	const sep =
		values.separator === 'slash'
			? '<span aria-hidden="true" {...b.separator()}>/</span>'
			: '<IconChevronRight aria-hidden="true" {...b.separator()} />'
	const glyph = (name: string) =>
		icons ? [`<${name} aria-hidden="true" {...b.icon()} />`] : []
	const item = (body: string[]) => [
		'<li {...b.item()}>',
		...body.map((line) => `\t${line}`),
		'</li>',
	]
	const lines: string[] = []
	const menuReveal = values.reveal === 'menu'
	links.forEach((link, i) => {
		if (i >= 1 && i <= hidden) {
			if (i > 1) return
			const names = links.slice(1, 1 + hidden).map((l) => `'${l.label}'`)
			lines.push(
				...item(
					menuReveal
						? [
								'<Menu>',
								'\t<Tooltip>',
								'\t\t<TooltipTrigger',
								'\t\t\trender={(tip) => (',
								`\t\t\t\t<MenuTrigger {...tip} aria-label="Show ${hiddenLabel(hidden)}" {...b.link()}>`,
								'\t\t\t\t\t<IconMoreHorizontal aria-hidden="true" {...b.ellipsis()} />',
								`\t\t\t\t\t${sep}`,
								'\t\t\t\t</MenuTrigger>',
								'\t\t\t)}',
								'\t\t/>',
								`\t\t<TooltipContent side="bottom">${hiddenLabel(hidden)}</TooltipContent>`,
								'\t</Tooltip>',
								'\t<MenuContent>',
								`\t\t<For each={[${names.join(', ')}]}>`,
								'\t\t\t{(step) => <MenuItem value={step} label={step} />}',
								'\t\t</For>',
								'\t</MenuContent>',
								'</Menu>',
							]
						: [
								'<button type="button" aria-label="Show full path" onClick={() => setExpanded(true)} {...b.link()}>',
								'\t<IconMoreHorizontal aria-hidden="true" {...b.ellipsis()} />',
								`\t${sep}`,
								'</button>',
							],
				),
			)
			return
		}
		if (i === menuAt) {
			lines.push(
				...item([
					'<Menu>',
					'\t<MenuTrigger {...b.link()}>',
					...glyph(link.name).map((l) => `\t\t${l}`),
					'\t\t<span {...b.label()}>{section()}</span>',
					`\t\t${sep}`,
					'\t</MenuTrigger>',
					'\t<MenuContent>',
					'\t\t<MenuRadioGroup value={section()} onValueChange={setSection}>',
					'\t\t\t<For each={sections}>',
					'\t\t\t\t{(label) => <MenuRadioItem value={label} label={label} />}',
					'\t\t\t</For>',
					'\t\t</MenuRadioGroup>',
					'\t</MenuContent>',
					'</Menu>',
				]),
			)
			return
		}
		const iconOnly = icons && i === 0
		const path = pathOf(links, i)
		lines.push(
			...item([
				`<a href="${path}"${iconOnly ? ` aria-label="${link.label}"` : ''} {...b.link()}>`,
				...glyph(link.name).map((l) => `\t${l}`),
				...(iconOnly ? [] : [`\t<span {...b.label()}>${link.label}</span>`]),
				`\t${sep}`,
				'</a>',
			]),
		)
	})
	lines.push(
		...item([
			'<span aria-current="page" {...b.page()}>',
			...glyph('IconFileText').map((l) => `\t${l}`),
			`\t<span {...b.label()}>${PAGE}</span>`,
			`\t${sep}`,
			'</span>',
		]),
	)
	const usesMenu = menuAt >= 0 || (hidden > 0 && menuReveal)
	const iconNames = [
		...(values.separator === 'slash' ? [] : ['IconChevronRight']),
		...(icons
			? [
					...links
						.filter((_, i) => i < 1 || i > hidden)
						.map((link) => link.name),
					'IconFileText',
				]
			: []),
		...(hidden > 0 ? ['IconMoreHorizontal'] : []),
	].sort()
	const menuParts = [
		'Menu',
		'MenuContent',
		...(hidden > 0 && menuReveal ? ['MenuItem'] : []),
		...(menuAt >= 0 ? ['MenuRadioGroup', 'MenuRadioItem'] : []),
		'MenuTrigger',
	]
	const solid = [
		...(menuAt >= 0 || (hidden > 0 && !menuReveal) ? ['createSignal'] : []),
		...(usesMenu ? ['For'] : []),
	]
	return [
		...(iconNames.length
			? [`import { ${iconNames.join(', ')} } from '@celados/glaze/icons'`]
			: []),
		...(usesMenu
			? [`import { ${menuParts.join(', ')} } from '@celados/glaze/menu'`]
			: []),
		"import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'",
		...(hidden > 0 && menuReveal
			? [
					"import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'",
				]
			: []),
		...(solid.length ? [`import { ${solid.join(', ')} } from 'solid-js'`] : []),
		'',
		'const b = breadcrumb()',
		...(menuAt >= 0
			? [
					`const sections = [${SIBLINGS.map((l) => `'${l}'`).join(', ')}]`,
					`const [section, setSection] = createSignal('${links[menuAt]!.label}')`,
				]
			: []),
		...(hidden > 0 && !menuReveal
			? ['const [expanded, setExpanded] = createSignal(false)']
			: []),
		...(values.collapse === 'overflow'
			? [
					'// Hides middle steps, from the second on, while the trail is wider than',
					'// its box: measure as in Collapse on overflow, below.',
				]
			: []),
		'',
		'<nav aria-label="Breadcrumb" {...b.root()}>',
		'\t<ol {...b.list()}>',
		...lines.map((line) => `\t\t${line}`),
		'\t</ol>',
		'</nav>',
	].join('\n')
}

const pick = <T,>(list: readonly T[]): T =>
	list[Math.floor(Math.random() * list.length)]!

export default {
	Component: BreadcrumbPlayground,
	controls: [
		{
			key: 'steps',
			label: 'Steps',
			section: 'Trail',
			options: [2, 3, 4, 5, 6].map((n) => ({
				value: String(n),
				label: String(n),
			})),
		},
		{
			key: 'collapse',
			label: 'Collapse',
			disabled: (values) => Number(values.steps) < 4,
			options: [
				{ value: 'never', label: 'Never' },
				{ value: 'overflow', label: 'When it overflows' },
				{ value: 'always', label: 'Always' },
			],
		},
		{
			key: 'reveal',
			label: 'Show hidden steps',
			disabled: (values) =>
				Number(values.steps) < 4 || values.collapse === 'never',
			options: [
				{ value: 'menu', label: 'In a menu' },
				{ value: 'expand', label: 'Expand in place' },
			],
		},
		{
			key: 'separator',
			label: 'Separator',
			options: [
				{ value: 'chevron', label: 'Chevron' },
				{ value: 'slash', label: 'Slash' },
			],
		},
		{ key: 'icons', label: 'Icons', section: 'Steps', toggle: true },
		{
			key: 'dropdown',
			label: 'Dropdown on a step',
			toggle: true,
			disabled: (values) => Number(values.steps) < 3,
		},
		{
			key: 'long',
			label: 'Long step name',
			toggle: true,
			disabled: (values) => Number(values.steps) < 3,
		},
	],
	initial: {
		steps: '6',
		collapse: 'overflow',
		reveal: 'menu',
		separator: 'chevron',
		icons: false,
		dropdown: true,
		long: false,
	},
	// FF's randomize: a slash a quarter of the time.
	shuffle: () => ({
		steps: pick(['3', '4', '5', '6']),
		icons: Math.random() > 0.5,
		dropdown: Math.random() > 0.5,
		collapse: pick(['never', 'overflow', 'always']),
		reveal: pick(['menu', 'expand']),
		separator: Math.random() > 0.75 ? 'slash' : 'chevron',
		long: Math.random() > 0.6,
	}),
	code,
	// Replay folds an expanded middle back up.
	replay: (values) =>
		values.reveal === 'expand' && values.collapse !== 'never'
			? true
			: undefined,
	stage: { minHeight: 280 },
} satisfies Playground
