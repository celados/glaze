import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	untrack,
} from 'solid-js'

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
	SidebarMenuSkeleton,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from '~/patterns/blocks/sidebar'

import { FooterCallout, FooterCalloutStack } from './demo-callouts'
import {
	sidebarPlayCallout,
	sidebarPlayDefaults,
	sidebarPlayFooterActions,
	sidebarPlayGroupActions,
	sidebarPlayHeaderActions,
	sidebarPlayLevel2,
	sidebarPlayMenuItems,
	sidebarPlayRowActions,
	sidebarPlayRowMenu,
	sidebarPlaySearch,
	sidebarPlaySectionLabels,
	sidebarPlayThreads,
	sidebarPlayWorkspace,
	type SidebarDocsIcon,
	type SidebarPlayState,
} from './demo-data'
import {
	ActionRow,
	DemoProvider,
	HeaderIconButton,
	icons,
	InsetTopbar,
	RowChevron,
	rowMarker,
	s,
	SearchField,
	ShellFrame,
	Tip,
	UserFooter,
	WorkspaceHeader,
} from './demo-parts'

const local = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 4, paddingRight: 6 },
	flush: { paddingBottom: 0 },
})

type Row = {
	key: string
	label: string
	badge?: string
	status?: 'active' | 'unread' | 'idle'
	icon?: SidebarDocsIcon
	active?: boolean
}

/** The playground's values as FF's `PlayState`: defaults, then the controls'. */
function playState(
	values: Record<string, string | boolean | number>,
): SidebarPlayState {
	const state = { ...sidebarPlayDefaults } as Record<string, unknown>
	for (const [key, value] of Object.entries(values)) {
		if (!(key in state)) continue
		state[key] =
			typeof state[key] === 'number' ? Number(value) : (value as unknown)
	}
	return state as SidebarPlayState
}

/**
 * FF's Sidebar playground (lib/docs/playgrounds/sidebar.tsx): one sidebar whose
 * layout, header, sections, two content levels, footer and callout follow the
 * playground's controls (FF's `PlayState`, lib/preset/sidebar-options.ts).
 */
export function SidebarPlaygroundDemo(props: {
	/** The controls' values by `PlayState` key; counts may come as strings. */
	values: Record<string, string | boolean | number>
}) {
	const st = createMemo(() => playState(props.values))
	// Which row the visitor last clicked: leaf and sub rows are selectable, so
	// the active highlight follows the pointer. Null falls back to the data's own
	// active row.
	const [selected, setSelected] = createSignal<string | null>(null)
	const [closedRows, setClosedRows] = createSignal<Record<string, boolean>>({})
	const isRowOpen = (key: string) => !closedRows()[key]
	const toggleRow = (key: string) =>
		setClosedRows((prev) => ({ ...prev, [key]: !prev[key] }))
	// The trigger, rail and shortcut collapse it on their own; the State control
	// sets it again.
	const [open, setOpen] = createSignal(untrack(() => st().state !== 'closed'))
	createEffect(
		() => st().state,
		(state) => {
			setOpen(state !== 'closed')
		},
		{ defer: true },
	)
	// Dismissing a callout drops it until the callout controls change.
	const [calloutGone, setCalloutGone] = createSignal(false)
	createEffect(
		() => `${st().footerCallout}:${st().footerCalloutStacked}`,
		() => {
			setCalloutGone(false)
		},
		{ defer: true },
	)
	createEffect(
		() => st().l1Primary,
		() => {
			setSelected(null)
		},
		{ defer: true },
	)

	const loading = () => st().state === 'loading'
	const headerHorizontal = () => st().headerStack === 'horizontal'
	const footerHorizontal = () => st().footerStack === 'horizontal'
	const headerActionSet = () =>
		sidebarPlayHeaderActions.slice(0, st().headerActions)
	const footerActionSet = () =>
		sidebarPlayFooterActions.slice(0, st().footerActions)
	// Only icon menus nest; a thread row is a leaf.
	const l1Children = () => st().l1Primary === 'menu' && st().l1Children
	const callout = () => (calloutGone() ? 'none' : st().footerCallout)
	// A promo card with no rows under it sits flush on the edge (inset only: the
	// other variants have a card edge or a border to clear).
	const calloutOnlyFooter = () =>
		callout() !== 'none' &&
		st().footerPrimary === 'none' &&
		footerActionSet().length === 0 &&
		st().design === 'inset'

	const rowButton = (
		action: (typeof sidebarPlayRowActions)[number],
		standalone: boolean,
	) => (
		<Show
			when={'menu' in action && action.menu}
			fallback={
				<Tip
					content={action.label}
					render={(trigger) => (
						<SidebarMenuAction
							{...trigger}
							showOnHover={standalone}
							icon={icons[action.icon]}
							aria-label={action.label}
						/>
					)}
				/>
			}
		>
			<Menu>
				<MenuTrigger
					render={(trigger) => (
						<SidebarMenuAction
							{...trigger}
							showOnHover={standalone}
							icon={icons[action.icon]}
							aria-label={action.label}
						/>
					)}
				/>
				<MenuContent>
					<For each={sidebarPlayRowMenu}>
						{(item) => <MenuItem icon={icons[item.icon]} label={item.label} />}
					</For>
				</MenuContent>
			</Menu>
		</Show>
	)

	/**
	 * Row actions of one level: one action is the canonical part, more go through
	 * the cluster that owns the row's gutter.
	 */
	const rowActions = (count: number) => {
		if (count === 0) return null
		const chosen = sidebarPlayRowActions.slice(-count)
		if (count === 1) return rowButton(chosen[0]!, true)
		return (
			<SidebarMenuActions showOnHover>
				<For each={chosen}>{(action) => rowButton(action, false)}</For>
			</SidebarMenuActions>
		)
	}

	const groupActionCluster = () =>
		st().sectionActions > 0 ? (
			<SidebarGroupActions>
				<For each={sidebarPlayGroupActions.slice(0, st().sectionActions)}>
					{(action) => (
						<Tip
							content={action.label}
							render={(trigger) => (
								<SidebarGroupAction
									{...trigger}
									icon={icons[action.icon]}
									aria-label={action.label}
								/>
							)}
						/>
					)}
				</For>
			</SidebarGroupActions>
		) : null

	// Level-1 rows follow the primary-element choice: thread titles carry status,
	// menu rows carry an icon.
	const level1 = (): Row[] =>
		st().l1Primary === 'threads'
			? sidebarPlayThreads.map((thread) => ({ ...thread, key: thread.label }))
			: sidebarPlayMenuItems.map((item) => ({ ...item, key: item.label }))

	const subTree = (parentKey: string) => (
		<SidebarMenuSub open={isRowOpen(parentKey)}>
			<For each={sidebarPlayLevel2}>
				{(row) => (
					<SidebarMenuSubItem>
						<SidebarMenuSubButton
							icon={st().l2Icon ? icons[row.icon] : undefined}
							href="#"
							isActive={selected() === `${parentKey}/${row.label}`}
							onClick={(event: MouseEvent) => {
								event.preventDefault()
								setSelected(`${parentKey}/${row.label}`)
							}}
						>
							{row.label}
						</SidebarMenuSubButton>
						<Show when={st().l2Badges && 'badge' in row && row.badge}>
							<SidebarMenuBadge>
								{'badge' in row ? row.badge : ''}
							</SidebarMenuBadge>
						</Show>
						{rowActions(st().l2Actions)}
					</SidebarMenuSubItem>
				)}
			</For>
		</SidebarMenuSub>
	)

	const contentSection = (index: 0 | 1) => (
		<SidebarGroup collapsible={st().sectionsCollapsible}>
			<SidebarGroupHeader>
				<SidebarGroupLabel>
					{sidebarPlaySectionLabels[st().l1Primary][index]}
				</SidebarGroupLabel>
				{groupActionCluster()}
			</SidebarGroupHeader>
			<SidebarGroupContent>
				<SidebarMenu>
					<Show
						when={!loading()}
						fallback={
							<For each={level1().slice(0, 4)}>
								{() => <SidebarMenuSkeleton showIcon />}
							</For>
						}
					>
						<For
							each={level1().slice(index === 0 ? 0 : 3, index === 0 ? 3 : 5)}
						>
							{(row) => {
								const key = `${index}/${row.key}`
								return (
									<SidebarMenuItem>
										<SidebarMenuButton
											icon={row.icon ? icons[row.icon] : undefined}
											styles={l1Children() ? rowMarker : undefined}
											// status="active" implies row-active, so once the visitor
											// selects another thread the streaming one demotes to
											// "unread": the dot stays filled, the highlight follows the
											// selection alone.
											status={
												row.status === 'active' &&
												selected() &&
												selected() !== key
													? 'unread'
													: row.status
											}
											isActive={selected() ? selected() === key : row.active}
											onClick={() =>
												l1Children() ? toggleRow(key) : setSelected(key)
											}
											aria-expanded={
												l1Children()
													? isRowOpen(key)
														? 'true'
														: 'false'
													: undefined
											}
											label={row.label}
											trailing={
												l1Children() ? (
													<RowChevron open={isRowOpen(key)} />
												) : undefined
											}
										/>
										<Show when={st().l1Badges && row.badge}>
											<SidebarMenuBadge>{row.badge}</SidebarMenuBadge>
										</Show>
										{/* A parent row spends its trailing slot on the chevron, so it
									    skips the row actions: with children on, the level-1 actions
									    live on the leaf rows one level down. */}
										<Show when={!l1Children()}>
											{rowActions(st().l1Actions)}
										</Show>
										<Show when={l1Children()}>{subTree(key)}</Show>
									</SidebarMenuItem>
								)
							}}
						</For>
					</Show>
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	)

	const brand = () => (
		<Show when={st().headerPrimary !== 'none'}>
			<WorkspaceHeader
				name={sidebarPlayWorkspace.name}
				tile={sidebarPlayWorkspace.tile}
				menu={st().headerPrimary === 'dropdown'}
			/>
		</Show>
	)

	return (
		<ShellFrame>
			<DemoProvider
				peek={st().collapsedBehavior}
				open={open()}
				onOpenChange={setOpen}
			>
				<Sidebar variant={st().design} styles={s.shell}>
					<SidebarHeader>
						{/* Vertical stacking keeps the brand row on its own line with
							    search and actions beneath as full-width rows; horizontal
							    collapses them to icon buttons sharing its line. */}
						<Show
							when={headerHorizontal()}
							fallback={
								<>
									{brand()}
									<div {...stylex.attrs(s.stack)}>
										<SearchField />
										<Show when={headerActionSet().length > 0}>
											<SidebarMenu aria-label="Actions">
												<For each={headerActionSet()}>
													{(action) => (
														<ActionRow
															icon={icons[action.icon]}
															label={action.label}
															shortcut={action.shortcut}
														/>
													)}
												</For>
											</SidebarMenu>
										</Show>
									</div>
								</>
							}
						>
							<div {...stylex.attrs(local.row)}>
								<div {...stylex.attrs(s.grow)}>{brand()}</div>
								<HeaderIconButton
									icon={icons.search}
									label="Search"
									shortcut={sidebarPlaySearch.shortcut}
									side="bottom"
								/>
								<For each={headerActionSet()}>
									{(action) => (
										<HeaderIconButton
											icon={icons[action.icon]}
											label={action.label}
											shortcut={action.shortcut}
											side="bottom"
										/>
									)}
								</For>
							</div>
						</Show>
					</SidebarHeader>
					<SidebarContent>
						{contentSection(0)}
						<Show when={!loading()}>{contentSection(1)}</Show>
					</SidebarContent>
					<Show
						when={
							st().footerPrimary === 'dropdown' ||
							footerActionSet().length > 0 ||
							callout() !== 'none'
						}
					>
						<SidebarFooter
							styles={calloutOnlyFooter() ? local.flush : undefined}
						>
							<Show when={callout() !== 'none'}>
								<Show
									when={st().footerCalloutStacked}
									fallback={
										<FooterCallout
											variant={callout() as 'inline'}
											content={sidebarPlayCallout}
											label="Sidebar is here — new in Fluid Functionalism"
											onDismiss={() => setCalloutGone(true)}
										/>
									}
								>
									<FooterCalloutStack
										variant={callout() as 'inline'}
										onEmpty={() => setCalloutGone(true)}
									/>
								</Show>
							</Show>
							{/* Vertical stacking puts the actions above the user row, so
								    identity stays anchored to the outer edge. */}
							<Show when={!footerHorizontal() && footerActionSet().length > 0}>
								<SidebarMenu aria-label="Footer actions">
									<For each={footerActionSet()}>
										{(action) => (
											<SidebarMenuItem>
												<SidebarMenuButton
													icon={icons[action.icon]}
													label={action.label}
												/>
											</SidebarMenuItem>
										)}
									</For>
								</SidebarMenu>
							</Show>
							<Show
								when={
									st().footerPrimary === 'dropdown' ||
									(footerHorizontal() && footerActionSet().length > 0)
								}
							>
								<div
									{...(footerHorizontal()
										? stylex.attrs(local.row)
										: { style: 'display:contents' })}
								>
									<Show when={st().footerPrimary === 'dropdown'}>
										<UserFooter grow={footerHorizontal()} />
									</Show>
									<Show when={footerHorizontal()}>
										<For each={footerActionSet()}>
											{(action) => (
												<HeaderIconButton
													icon={icons[action.icon]}
													label={action.label}
													side="top"
												/>
											)}
										</For>
									</Show>
								</div>
							</Show>
						</SidebarFooter>
					</Show>
				</Sidebar>
				<SidebarInset
					styles={st().design === 'floating' ? s.insetFloating : s.inset}
				>
					<InsetTopbar />
				</SidebarInset>
			</DemoProvider>
		</ShellFrame>
	)
}
