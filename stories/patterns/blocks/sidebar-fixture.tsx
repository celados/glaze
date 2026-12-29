import type { IconComponent } from '@celados/glaze/primitives/icon'

import { Avatar } from '@celados/glaze/avatar'
import {
	IconBell,
	IconChevronsUpDown,
	IconFolder,
	IconHome,
	IconInbox,
	IconPlus,
	IconSettings,
} from '@celados/glaze/icons'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show, untrack } from 'solid-js'

import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupAction,
	SidebarGroupActions,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuActions,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarProvider,
	SidebarSeparator,
	SidebarTrigger,
} from '../../../patterns/blocks/sidebar'
import {
	sidebarAccounts,
	sidebarCopy,
	sidebarParts,
	sidebarShortHeights,
	type SidebarIconName,
} from '../../../verification/fluid/fixture-data-b2'

// The Sidebar's scenario frame (the old `fluid-sidebar` fixture case): a smaller
// sidebar pinned to a bounded frame, in the variants, sides and collapse modes
// the docs page does not show.

const b = stylex.create({
	// The frame: a bounded box the full-height shell is pinned to.
	frame: {
		position: 'relative',
		width: 720,
		height: 480,
		overflow: 'hidden',
		backgroundColor: colors.background,
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	// `min-h-0 h-full` on the provider, `h-full` on the shell (FF's `h-svh`).
	fillProvider: { minHeight: 0, height: '100%' },
	fillShell: { height: '100%' },
	bar: {
		display: 'flex',
		height: 48,
		alignItems: 'center',
		gap: 8,
		paddingInline: 12,
		fontSize: 13,
	},
	body: { paddingInline: 16, fontSize: 13, color: colors.mutedForeground },
})

const glyphs: Record<SidebarIconName, IconComponent> = {
	home: IconHome,
	inbox: IconInbox,
	folder: IconFolder,
	bell: IconBell,
	chevrons: IconChevronsUpDown,
	plus: IconPlus,
	settings: IconSettings,
}

function SidebarPartsContent() {
	return (
		<SidebarContent>
			<SidebarGroup collapsible>
				<SidebarGroupHeader>
					<SidebarGroupLabel>{sidebarParts.header}</SidebarGroupLabel>
					<SidebarGroupActions>
						<SidebarGroupAction icon={glyphs.plus} aria-label="Add" />
						<SidebarGroupAction icon={glyphs.settings} aria-label="Settings" />
					</SidebarGroupActions>
				</SidebarGroupHeader>
				<SidebarGroupContent>
					<SidebarMenu>
						<For each={sidebarParts.rows}>
							{(row) => (
								<SidebarMenuItem>
									<SidebarMenuButton
										icon={'icon' in row ? glyphs[row.icon] : undefined}
										size={'size' in row ? row.size : undefined}
										variant={'variant' in row ? row.variant : undefined}
										dot={'dot' in row ? row.dot : undefined}
										status={'status' in row ? row.status : undefined}
										data-key={row.key}
										label={row.label}
									/>
									<Show when={'badge' in row && row.badge}>
										{(badge) => <SidebarMenuBadge>{badge()}</SidebarMenuBadge>}
									</Show>
									<Show
										when={'action' in row && row.action === 'cluster'}
										fallback={
											<Show when={'action' in row}>
												<SidebarMenuAction
													showOnHover={
														'action' in row && row.action === 'hover'
													}
													icon={glyphs.plus}
													aria-label="Add"
												/>
											</Show>
										}
									>
										<SidebarMenuActions showOnHover>
											<SidebarMenuAction icon={glyphs.plus} aria-label="Add" />
											<SidebarMenuAction
												icon={glyphs.settings}
												aria-label="Settings"
											/>
										</SidebarMenuActions>
									</Show>
								</SidebarMenuItem>
							)}
						</For>
					</SidebarMenu>
				</SidebarGroupContent>
			</SidebarGroup>
			<SidebarGroup collapsible>
				<SidebarGroupHeader>
					<SidebarGroupLabel>{sidebarParts.other}</SidebarGroupLabel>
					<SidebarGroupAction icon={glyphs.plus} aria-label="Add" />
				</SidebarGroupHeader>
				<SidebarGroupContent>
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton icon={glyphs.home} label="Plain row" />
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarGroupContent>
			</SidebarGroup>
		</SidebarContent>
	)
}

/**
 * A two-line `lg` row (`two-line` modes): avatar, name, the `description` under
 * it, and the switcher's chevron.
 */
function AccountRow(props: {
	row: (typeof sidebarAccounts)[keyof typeof sidebarAccounts]
	rowKey: string
}) {
	const Chevrons = glyphs.chevrons
	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				size="lg"
				data-key={props.rowKey}
				// Decorative initials: the label names the row.
				icon={
					<Avatar
						size="sm"
						name={props.row.label}
						initials={props.row.initials}
						aria-hidden="true"
					/>
				}
				label={props.row.label}
				description={props.row.description}
				trailing={<Chevrons size={16} strokeWidth={1.5} />}
			/>
		</SidebarMenuItem>
	)
}

/**
 * The sidebar in a 720x480 frame, one composition per `mode`
 * (verification/fluid/fixture-data-b2.ts `sidebarModes`, plus the icon-rail
 * modes): the variants, sides, collapse modes and row parts the FF docs page
 * does not show.
 */
export function SidebarFixture(props: { mode: string }) {
	const mode = untrack(() => props.mode)
	const [projectsOpen, setProjectsOpen] = createSignal(true)
	const [active, setActive] = createSignal<string>('dashboard')
	const variant =
		mode === 'floating' ? 'floating' : mode === 'inset' ? 'inset' : 'sidebar'
	const side = mode === 'right' ? 'right' : 'left'
	const peek =
		mode === 'peek' ? 'hover' : mode === 'peek-click' ? 'click' : 'none'
	// `icon*`: the icon-rail collapse; `icon` starts expanded, the others on the
	// rail, and `icon-tooltip` rests the pointer on a row to show its label
	// tooltip.
	const icon = mode.startsWith('icon')
	const closed =
		mode === 'collapsed' ||
		mode === 'peek' ||
		mode === 'peek-click' ||
		mode === 'icon-collapsed' ||
		mode === 'icon-tooltip' ||
		mode === 'icon-two-line'
	const twoLine = mode.endsWith('two-line')
	if (mode === 'icon-tooltip')
		onSettled(() => {
			const id = setTimeout(() => {
				const row = document.querySelector<HTMLElement>(
					'[data-slot="sidebar"] [data-key="inbox"]',
				)
				const box = row?.getBoundingClientRect()
				if (!row || !box) return
				// UI SDK's tooltip opens on `pointerenter` (a lone `pointermove`
				// does not), then waits its 600ms delay.
				const init = {
					pointerType: 'mouse',
					clientX: box.left + box.width / 2,
					clientY: box.top + box.height / 2,
				}
				row.dispatchEvent(
					new PointerEvent('pointerover', { ...init, bubbles: true }),
				)
				row.dispatchEvent(new PointerEvent('pointerenter', init))
				row.dispatchEvent(
					new PointerEvent('pointermove', { ...init, bubbles: true }),
				)
			}, 50)
			return () => clearTimeout(id)
		})
	const platform = () => (
		<SidebarGroup>
			<SidebarGroupLabel>{sidebarCopy.platform}</SidebarGroupLabel>
			<SidebarGroupContent>
				<SidebarMenu>
					<For each={sidebarCopy.nav}>
						{(item) => (
							<SidebarMenuItem>
								<SidebarMenuButton
									icon={glyphs[item.icon]}
									isActive={active() === item.key}
									disabled={'disabled' in item ? item.disabled : undefined}
									onClick={
										'sub' in item
											? () => setProjectsOpen((open) => !open)
											: () => setActive(item.key)
									}
									data-key={item.key}
									label={item.label}
								/>
								<Show when={'badge' in item && item.badge}>
									{(badge) => <SidebarMenuBadge>{badge()}</SidebarMenuBadge>}
								</Show>
								<Show when={'sub' in item}>
									<SidebarMenuAction
										showOnHover
										icon={glyphs.plus}
										aria-label="Add project"
									/>
									<SidebarMenuSub open={projectsOpen()}>
										<For each={sidebarCopy.projects}>
											{(project) => (
												<SidebarMenuSubItem>
													<SidebarMenuSubButton
														href="#"
														isActive={active() === project}
														onClick={(event: MouseEvent) => {
															event.preventDefault()
															setActive(project)
														}}
													>
														{project}
													</SidebarMenuSubButton>
												</SidebarMenuSubItem>
											)}
										</For>
									</SidebarMenuSub>
								</Show>
							</SidebarMenuItem>
						)}
					</For>
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	)
	const threads = () => (
		<SidebarGroup collapsible>
			<SidebarGroupHeader>
				<SidebarGroupLabel>{sidebarCopy.threads}</SidebarGroupLabel>
			</SidebarGroupHeader>
			<SidebarGroupContent>
				<SidebarMenu>
					<For each={sidebarCopy.threadItems}>
						{(item) => (
							<SidebarMenuItem>
								<SidebarMenuButton
									status={
										active() === item.key
											? 'active'
											: item.status === 'active'
												? 'idle'
												: item.status
									}
									onClick={() => setActive(item.key)}
									data-key={item.key}
									label={item.label}
								/>
							</SidebarMenuItem>
						)}
					</For>
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	)
	return (
		<div
			data-frame
			{...stylex.attrs(b.frame)}
			style={
				mode in sidebarShortHeights
					? `height:${sidebarShortHeights[mode as keyof typeof sidebarShortHeights]}px`
					: undefined
			}
		>
			<SidebarProvider
				defaultOpen={!closed}
				peek={peek}
				persist={false}
				styles={b.fillProvider}
			>
				<Sidebar
					side={side}
					variant={variant}
					collapsible={mode === 'static' ? 'none' : icon ? 'icon' : 'offcanvas'}
					styles={b.fillShell}
				>
					<SidebarHeader>
						<SidebarMenu>
							<Show
								when={twoLine}
								fallback={
									<SidebarMenuItem>
										<SidebarMenuButton
											icon={glyphs.home}
											size="lg"
											label={sidebarCopy.workspace}
										/>
									</SidebarMenuItem>
								}
							>
								<AccountRow
									row={sidebarAccounts.workspace}
									rowKey="workspace"
								/>
							</Show>
						</SidebarMenu>
					</SidebarHeader>
					<Show when={mode !== 'parts'} fallback={<SidebarPartsContent />}>
						<SidebarContent>
							<Show
								when={mode === 'short'}
								fallback={
									<>
										{platform()}
										<SidebarSeparator />
										{threads()}
									</>
								}
							>
								{threads()}
								<SidebarSeparator />
								{platform()}
							</Show>
						</SidebarContent>
					</Show>
					<SidebarFooter>
						<SidebarMenu>
							<Show
								when={twoLine}
								fallback={
									<SidebarMenuItem>
										<SidebarMenuButton
											icon={glyphs.settings}
											label={sidebarCopy.settings}
										/>
									</SidebarMenuItem>
								}
							>
								<AccountRow row={sidebarAccounts.account} rowKey="account" />
							</Show>
						</SidebarMenu>
					</SidebarFooter>
				</Sidebar>
				<SidebarInset>
					<div {...stylex.attrs(b.bar)}>
						<SidebarTrigger />
						<span>{sidebarCopy.title}</span>
					</div>
					<p {...stylex.attrs(b.body)}>{sidebarCopy.body}</p>
				</SidebarInset>
			</SidebarProvider>
		</div>
	)
}
