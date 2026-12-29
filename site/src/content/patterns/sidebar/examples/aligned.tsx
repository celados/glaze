import { Button } from '@celados/glaze/button'
import { IconChevronDown } from '@celados/glaze/icons'
import { Menu, MenuContent, MenuTrigger } from '@celados/glaze/menu'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import { Portal } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, Show } from 'solid-js'

import {
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupAction,
	SidebarGroupActions,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuActions,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
} from '~/patterns/blocks/sidebar'

import {
	sidebarAiWorkspace,
	sidebarAlignFooterIcons,
	sidebarAlignHeaderIcons,
	sidebarPlayThreads,
} from './demo-data'
import {
	DemoRailShell,
	icons,
	s,
	UserFooter,
	WorkspaceMenuItems,
} from './demo-parts'

// Functional and perfectly aligned: one rhythm everywhere, 24px icon buttons
// with 16px icons from header to footer. The guides are measured, not drawn
// from constants.

const align = stylex.create({
	// FF's workspace header: the name semibold, in the foreground.
	identityStrong: {
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	stage: { position: 'relative', alignSelf: 'stretch', width: '100%' },
	row: { display: 'flex', alignItems: 'center', gap: 4, paddingRight: 6 },
	grow: { minWidth: 0, flex: 1, marginRight: -6 },
	cluster: { display: 'flex', alignItems: 'center', gap: 4 },
	guide: {
		position: 'absolute',
		zIndex: 60,
		width: 1,
		opacity: 0.4,
		pointerEvents: 'none',
		backgroundColor: 'var(--focus-ring, #6B97FF)',
	},
	tile: {
		display: 'flex',
		width: 20,
		height: 20,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		marginLeft: -2,
		marginRight: -2,
		borderRadius: shape.small,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontSize: 10,
		fontVariationSettings: font.semibold,
	},
})

type FrameBox = { left: number; top: number; height: number }

/** The left of the first text run inside an element. */
function textLeft(element: Element) {
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (!node.textContent?.trim()) continue
		const range = document.createRange()
		range.selectNodeContents(node)
		return range.getBoundingClientRect().left
	}
	return element.getBoundingClientRect().left
}

/**
 * Icon alignment: header buttons, row action clusters and footer buttons all on
 * the same vertical axes. The guides are not drawn from constants: every icon's
 * centre is measured and each distinct axis gets a line, so the demo proves the
 * rhythm rather than asserting it. One row keeps its cluster pinned visible
 * until the visitor's pointer takes over.
 */
export default function Aligned() {
	const [frame, setFrame] = createSignal<HTMLElement | undefined>()
	const [guides, setGuides] = createSignal<number[]>([])
	const [box, setBox] = createSignal<FrameBox | undefined>()
	const [cursorInside, setCursorInside] = createSignal(false)
	const [inView, setInView] = createSignal(false)
	createEffect(frame, (root) => {
		if (!root) return
		const intersection = new IntersectionObserver(
			([entry]) => setInView(entry!.isIntersecting),
			{ threshold: 0.5 },
		)
		intersection.observe(root)
		const measureBox = () => {
			const rect = root.getBoundingClientRect()
			setBox({
				left: rect.left + window.scrollX,
				top: rect.top + window.scrollY,
				height: rect.height,
			})
		}
		const measure = () => {
			measureBox()
			const rootRect = root.getBoundingClientRect()
			const xs: number[] = []
			// Each icon contributes both edges of its 24px slot, so every column
			// reads as a pair of rails around the button.
			root
				.querySelectorAll(
					'[data-guide] svg, [data-guide-img], [data-sidebar="menu-action"] svg, [data-sidebar="group-action"] svg, [data-guide-rows] [data-sidebar="menu-button"] svg, [data-guide-rows] [data-sidebar="menu-button"][data-status] > span:first-child',
				)
				.forEach((element) => {
					const rect = element.getBoundingClientRect()
					const center = rect.left + rect.width / 2 - rootRect.left
					xs.push(center - 12, center + 12)
				})
			// Label-start axes get one line at the text's leading edge.
			root
				.querySelectorAll(
					'[data-guide-text], [data-guide-rows] [data-sidebar="group-label"]',
				)
				.forEach((element) => {
					xs.push(textLeft(element) - rootRect.left)
				})
			xs.sort((a, b) => a - b)
			// Merge edges within 2px: hidden clusters overlay the visible one.
			const merged: number[] = []
			for (const x of xs)
				if (!merged.length || x - merged[merged.length - 1]! > 2) merged.push(x)
			setGuides((prev) =>
				prev.length === merged.length && prev.every((v, i) => v === merged[i])
					? prev
					: merged,
			)
		}
		measure()
		const resize = new ResizeObserver(measure)
		resize.observe(root)
		const mutation = new MutationObserver(measure)
		mutation.observe(root, { childList: true, subtree: true })
		const timer = setTimeout(measure, 300)
		return () => {
			intersection.disconnect()
			resize.disconnect()
			mutation.disconnect()
			clearTimeout(timer)
		}
	})
	return (
		<div
			ref={(element: HTMLDivElement) => setFrame(element)}
			{...stylex.props(align.stage)}
			onPointerEnter={() => setCursorInside(true)}
			onPointerMove={() => setCursorInside(true)}
			onPointerDown={() => setCursorInside(true)}
			onPointerLeave={() => setCursorInside(false)}
		>
			<DemoRailShell>
				<SidebarHeader>
					<div {...stylex.props(align.row)}>
						{/* The workspace dropdown, on the grid: tile nudged onto the leading
						    axis, chevron in a 24px slot, and the wrapper's negative margin
						    puts that slot on the next 28px column beside the buttons. */}
						<div {...stylex.props(align.grow)}>
							<SidebarMenu aria-label="Workspace">
								<SidebarMenuItem>
									<Menu>
										<MenuTrigger
											render={(trigger) => (
												<SidebarMenuButton
													{...trigger}
													aria-label="Switch workspace"
													labelStyles={align.identityStrong}
													label={sidebarAiWorkspace}
													icon={
														<span
															aria-hidden="true"
															data-guide-img=""
															{...stylex.props(align.tile)}
														>
															A
														</span>
													}
													trailing={
														<span
															data-guide=""
															{...stylex.props(s.trailingSlot)}
														>
															<IconChevronDown size={16} strokeWidth={1.5} />
														</span>
													}
												/>
											)}
										/>
										<MenuContent align="start">
											<WorkspaceMenuItems />
										</MenuContent>
									</Menu>
								</SidebarMenuItem>
							</SidebarMenu>
						</div>
						<div data-guide="" {...stylex.props(align.cluster)}>
							<For each={sidebarAlignHeaderIcons}>
								{(entry) => (
									<Button
										variant="ghost"
										leadingIcon={icons[entry.icon]}
										aria-label={entry.label}
										styles={s.iconButton}
									/>
								)}
							</For>
						</div>
					</div>
				</SidebarHeader>
				<SidebarContent>
					<SidebarGroup collapsible data-guide-rows="">
						<SidebarGroupHeader>
							<SidebarGroupLabel>Threads</SidebarGroupLabel>
							{/* The section header's own actions sit on the same trailing axes. */}
							<SidebarGroupActions>
								<SidebarGroupAction icon={icons.plus} aria-label="New thread" />
								<SidebarGroupAction
									icon={icons['sliders-horizontal']}
									aria-label="Filter threads"
								/>
								<SidebarGroupAction
									icon={icons['more-horizontal']}
									aria-label="More options"
								/>
							</SidebarGroupActions>
						</SidebarGroupHeader>
						<SidebarGroupContent>
							<SidebarMenu>
								{/* Badges keep the rightmost slot; the hover cluster slides in
							    left of them. */}
								<For each={sidebarPlayThreads}>
									{(thread, index) => {
										const pinned = () =>
											inView() && !cursorInside() && index() === 1
										return (
											<SidebarMenuItem>
												<SidebarMenuButton
													status={
														thread.status === 'active'
															? 'unread'
															: thread.status
													}
													styles={pinned() ? s.pinnedRow : undefined}
													label={thread.label}
												/>
												<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
												<SidebarMenuActions
													showOnHover
													styles={pinned() ? s.pinnedActions : undefined}
												>
													<SidebarMenuAction
														icon={icons['corner-down-right']}
														aria-label="Branch thread"
													/>
													<SidebarMenuAction
														icon={icons.link}
														aria-label="Share thread"
													/>
													<SidebarMenuAction
														icon={icons['more-vertical']}
														aria-label="More options"
													/>
												</SidebarMenuActions>
											</SidebarMenuItem>
										)
									}}
								</For>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
				<SidebarFooter>
					{/* The header's inline pattern, mirrored: the user row keeps the
					    leading run and the two icons sit past its chevron, on the same
					    trailing axes as everything above. */}
					<div {...stylex.props(align.row)}>
						<div {...stylex.props(align.grow)}>
							<UserFooter />
						</div>
						<div data-guide="" {...stylex.props(align.cluster)}>
							<For each={sidebarAlignFooterIcons}>
								{(entry) => (
									<Button
										variant="ghost"
										leadingIcon={icons[entry.icon]}
										aria-label={entry.label}
										styles={s.iconButton}
									/>
								)}
							</For>
						</div>
					</div>
				</SidebarFooter>
			</DemoRailShell>
			{/* One line per measured axis, on the accent so they read as guides,
			    not chrome: body-portaled above the menu popups. */}
			<Show when={box()}>
				{(frameBox) => (
					<Portal mount={document.body}>
						<For each={guides()}>
							{(x) => (
								<span
									aria-hidden="true"
									{...stylex.props(align.guide)}
									style={`left:${frameBox().left + x - 0.5}px;top:${frameBox().top}px;height:${frameBox().height}px`}
								/>
							)}
						</For>
					</Portal>
				)}
			</Show>
		</div>
	)
}
