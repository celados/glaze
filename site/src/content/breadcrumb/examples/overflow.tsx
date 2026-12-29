import { IconChevronRight, IconMoreHorizontal } from '@celados/glaze/icons'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, flush, For, onSettled, Show } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
		width: '100%',
	},
	frame: (width: number) => ({
		position: 'relative',
		width,
		maxWidth: '100%',
		boxSizing: 'border-box',
		paddingInline: 8,
		paddingBlock: 4,
		borderRadius: 8,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
	}),
	handle: {
		position: 'absolute',
		top: '50%',
		right: -6,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 12,
		height: 32,
		translate: '0 -50%',
		borderRadius: 9999,
		backgroundColor: colors.background,
		cursor: 'ew-resize',
		touchAction: 'none',
	},
	grip: {
		width: 4,
		height: 20,
		borderRadius: 9999,
		backgroundColor: colors.mutedForeground,
	},
	hint: {
		margin: 0,
		fontSize: 12,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
})

const steps = ['Home', 'Projects', 'Website', 'Design', 'Drafts']

/** A step's path: the steps up to it. */
const path = (label: string) =>
	label === 'Home'
		? '/'
		: `/${steps
				.slice(1, steps.indexOf(label) + 1)
				.join('/')
				.toLowerCase()}`

// The trail hides steps after Home, nearest first, while the current page
// would be cut; the ellipsis menu lists them. Drag the edge to resize.
export default function BreadcrumbOverflow() {
	const b = breadcrumb()
	const [width, setWidth] = createSignal(340)
	const [hidden, setHidden] = createSignal(0)
	let list!: HTMLOListElement
	const shown = () => steps.filter((_, i) => i === 0 || i > hidden())
	// Crumbs shrink before the list overflows: a step whose box or label no
	// longer fits its content is cut.
	const cut = () =>
		[...list.querySelectorAll<HTMLElement>('li, li span')].some(
			(part) => part.scrollWidth > part.clientWidth + 1,
		)
	const fit = () => {
		setHidden(0)
		flush()
		while (cut() && hidden() < steps.length - 1) {
			setHidden(hidden() + 1)
			flush()
		}
	}
	onSettled(() => {
		const observer = new ResizeObserver(fit)
		observer.observe(list)
		// Widths change again once the web font arrives.
		void document.fonts.ready.then(fit)
		return () => observer.disconnect()
	})
	let drag: { x: number; width: number } | undefined
	const resize = (next: number) => setWidth(Math.min(560, Math.max(200, next)))
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.frame(width()))}>
				<nav aria-label="Breadcrumb" {...b.root()}>
					<ol ref={(el) => (list = el)} {...b.list()}>
						<For each={shown()}>
							{(label, i) => (
								<>
									<li {...b.item()}>
										<a href={path(label)} {...b.link()}>
											<span {...b.label()}>{label}</span>
											<IconChevronRight aria-hidden="true" {...b.separator()} />
										</a>
									</li>
									<Show when={i() === 0 && hidden() > 0}>
										<li {...b.item()}>
											<Menu>
												<MenuTrigger
													aria-label={`Show ${hidden()} hidden steps`}
													{...b.link()}
												>
													<IconMoreHorizontal
														aria-hidden="true"
														{...b.ellipsis()}
													/>
													<IconChevronRight
														aria-hidden="true"
														{...b.separator()}
													/>
												</MenuTrigger>
												<MenuContent>
													<For each={steps.slice(1, hidden() + 1)}>
														{(step) => <MenuItem value={step} label={step} />}
													</For>
												</MenuContent>
											</Menu>
										</li>
									</Show>
								</>
							)}
						</For>
						<li {...b.item()}>
							<span aria-current="page" {...b.page()}>
								<span {...b.label()}>Roadmap.md</span>
								<IconChevronRight aria-hidden="true" {...b.separator()} />
							</span>
						</li>
					</ol>
				</nav>
				<div
					role="separator"
					aria-orientation="vertical"
					aria-label="Resize"
					aria-valuemin={200}
					aria-valuemax={560}
					aria-valuenow={width()}
					tabindex="0"
					onKeyDown={(event) => {
						if (event.key === 'ArrowLeft') resize(width() - 20)
						if (event.key === 'ArrowRight') resize(width() + 20)
					}}
					onPointerDown={(event) => {
						event.currentTarget.setPointerCapture(event.pointerId)
						drag = { x: event.clientX, width: width() }
					}}
					onPointerMove={(event) => {
						if (drag) resize(drag.width + (event.clientX - drag.x) * 2)
					}}
					onPointerUp={() => (drag = undefined)}
					{...stylex.attrs(s.handle)}
				>
					<span {...stylex.attrs(s.grip)} />
				</div>
			</div>
			<p {...stylex.attrs(s.hint)}>Drag the edge to resize</p>
		</div>
	)
}
