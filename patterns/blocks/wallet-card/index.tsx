import type { JSX } from '@solidjs/web'

import {
	IconArrowDownToLine,
	IconArrowUp,
	IconBell,
	IconCheck,
	IconChevronDown,
	IconCopy,
	IconCreditCard,
	IconEye,
	IconEyeOff,
	IconRepeat,
	IconRotateCcwClock,
	IconSearch,
	IconTrendingDown,
	IconTrendingUp,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import { ActionSwapIcon, ActionSwapText } from '../../effects/action-swap'
import { compactPress } from '../../shared/compact-motion'
import {
	attachWalletDelta,
	attachWalletPanel,
	attachWalletPing,
} from './motion'
import { walletStyles as s } from './styles'
// The same account appears in its sizer, trigger and list; each avatar requires its own owner.
export type WalletAccount = {
	id: string
	name: string
	address: string
	avatar?: () => JSX.Element
}
export type WalletCardProps = {
	accounts: WalletAccount[]
	accountId?: string
	defaultAccountId?: string
	onAccountChange?: (id: string) => void
	balance: number
	balancePrefix?: string
	defaultChange?: number
	defaultBalanceHidden?: boolean
	onSend?: () => void
	onDeposit?: () => void
	onSwap?: () => void
	onBuy?: () => void
	searchPlaceholder?: string
	searchRecent?: string[]
	onSearchChange?: (value: string) => void
	onSearchSubmit?: (value: string) => void
	hasNotifications?: boolean
	onNotifications?: () => void
	class?: string
}
const truncate = (value: string) =>
	value.length > 12 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value
function Avatar(props: { account?: WalletAccount }) {
	return (
		<Show when={props.account}>
			{(account) => (
				<Show
					when={account().avatar}
					fallback={
						<img
							src={`https://api.dicebear.com/9.x/glass/svg?seed=${encodeURIComponent(account().id || account().address)}`}
							alt={account().name}
							{...stylex.props(s.avatar)}
						/>
					}
				>
					{account().avatar?.()}
				</Show>
			)}
		</Show>
	)
}
function CopyButton(props: { value: string }) {
	const [copied, setCopied] = createSignal(false)
	let timer: ReturnType<typeof setTimeout> | undefined,
		alive = true
	onCleanup(() => {
		alive = false
		clearTimeout(timer)
	})
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(props.value)
		} catch {
			/* Match source feedback even where clipboard is unavailable. */
		}
		if (!alive) return
		setCopied(true)
		clearTimeout(timer)
		timer = setTimeout(() => setCopied(false), 1400)
	}
	return (
		<button
			type="button"
			aria-label={copied() ? 'Copied' : 'Copy address'}
			onClick={(event) => {
				event.stopPropagation()
				void copy()
			}}
			{...stylex.props(s.copy)}
		>
			<ActionSwapIcon
				value={copied() ? 'check' : 'copy'}
				animation="cascade"
				class={stylex.props(s.glyph14).class}
			>
				<Show
					when={copied()}
					fallback={<IconCopy {...stylex.props(s.glyph14)} />}
				>
					<IconCheck {...stylex.props(s.glyph14, s.copied)} />
				</Show>
			</ActionSwapIcon>
		</button>
	)
}
function AccountSwitcher(props: {
	accounts: WalletAccount[]
	active?: WalletAccount
	onSelect: (id: string) => void
}) {
	const [open, setOpen] = createSignal(false),
		[armed, setArmed] = createSignal(false),
		attach = motion((root: HTMLElement) => {
			const observer = new MutationObserver(() =>
				setArmed(
					root.querySelector<HTMLElement>('[data-wallet-panel]')?.dataset
						.armed === 'true',
				),
			)
			observer.observe(root, {
				subtree: true,
				attributes: true,
				attributeFilter: ['data-armed'],
			})
			const dispose = attachWalletPanel(root, {
				kind: 'account',
				onClose: () => setOpen(false),
			})
			return () => {
				observer.disconnect()
				dispose()
			}
		})
	return (
		<div
			ref={attach}
			data-open={String(open())}
			{...stylex.props(s.accountRoot)}
		>
			<div aria-hidden="true" {...stylex.props(s.head, s.sizer)}>
				<Avatar account={props.active ?? props.accounts[0]} />
				<span {...stylex.props(s.sizerGrid)}>
					<For each={props.accounts}>
						{(account) => (
							<span {...stylex.props(s.sizerName)}>{account.name}</span>
						)}
					</For>
				</span>
				<IconChevronDown {...stylex.props(s.glyph16)} />
			</div>
			<button
				type="button"
				data-wallet-trigger
				aria-haspopup="listbox"
				aria-expanded={open() ? 'true' : 'false'}
				onClick={() => setOpen(true)}
				{...stylex.props(s.head, s.trigger)}
			>
				<Avatar account={props.active} />
				<span {...stylex.props(s.name)}>
					{props.active?.name ?? 'Select account'}
				</span>
				<span {...stylex.props(s.muted)}>
					<IconChevronDown {...stylex.props(s.glyph16)} />
				</span>
			</button>
			<div
				data-wallet-panel
				role="listbox"
				aria-label="Wallet accounts"
				{...stylex.props(s.panel)}
			>
				<div data-wallet-body>
					<button
						type="button"
						onClick={() => setOpen(false)}
						{...stylex.props(s.head, s.panelHead)}
					>
						<Avatar account={props.active} />
						<span {...stylex.props(s.name, s.panelName)}>
							{props.active?.name ?? 'Select account'}
						</span>
						<span data-wallet-chevron {...stylex.props(s.muted)}>
							<IconChevronDown {...stylex.props(s.glyph16)} />
						</span>
					</button>
					<ScrollArea styles={s.scroll}>
						<ScrollAreaViewport styles={s.scrollViewport}>
							<ScrollAreaContent>
								<ul {...stylex.props(s.list, !armed() && s.unarmed)}>
									<For each={props.accounts}>
										{(account) => {
											const selected = () => account.id === props.active?.id,
												hover = () => !selected() && armed()
											return (
												<li
													data-wallet-item
													{...stylex.props(
														s.accountRow,
														selected() && s.selected,
														hover() && s.rowHover,
													)}
												>
													<button
														type="button"
														role="option"
														aria-selected={selected() ? 'true' : 'false'}
														onClick={() => {
															props.onSelect(account.id)
															setOpen(false)
														}}
														{...stylex.props(s.option)}
													>
														<Avatar account={account} />
														<span {...stylex.props(s.accountText)}>
															<span {...stylex.props(s.optionName)}>
																{account.name}
															</span>
															<span {...stylex.props(s.address)}>
																{truncate(account.address)}
															</span>
														</span>
														<Show when={selected()}>
															<IconCheck
																{...stylex.props(s.glyph16, s.check)}
															/>
														</Show>
													</button>
													<CopyButton value={account.address} />
												</li>
											)
										}}
									</For>
								</ul>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				</div>
			</div>
		</div>
	)
}
function SearchBar(props: {
	placeholder?: string
	recent?: string[]
	onChange?: (value: string) => void
	onSubmit?: (value: string) => void
}) {
	const [open, setOpen] = createSignal(false),
		[value, setValue] = createSignal(''),
		[armed, setArmed] = createSignal(false),
		query = () => value().trim().toLowerCase(),
		filtered = createMemo(() =>
			query()
				? (props.recent ?? []).filter((term) =>
						term.toLowerCase().includes(query()),
					)
				: (props.recent ?? []),
		),
		attach = motion((root: HTMLElement) => {
			const observer = new MutationObserver(() =>
				setArmed(
					root.querySelector<HTMLElement>('[data-wallet-panel]')?.dataset
						.armed === 'true',
				),
			)
			observer.observe(root, {
				subtree: true,
				attributes: true,
				attributeFilter: ['data-armed'],
			})
			const dispose = attachWalletPanel(root, {
				kind: 'search',
				onClose: () => setOpen(false),
			})
			return () => {
				observer.disconnect()
				dispose()
			}
		})
	const submit = (term: string) => {
		props.onSubmit?.(term)
		setOpen(false)
	}
	return (
		<div
			ref={attach}
			data-open={String(open())}
			{...stylex.props(s.searchRoot)}
		>
			<button
				type="button"
				data-wallet-trigger
				aria-label="Search"
				aria-expanded={open() ? 'true' : 'false'}
				onClick={() => setOpen(true)}
				{...stylex.props(s.searchTrigger)}
			>
				<IconSearch {...stylex.props(s.glyph16)} />
			</button>
			<div data-wallet-panel {...stylex.props(s.panel, s.searchPanel)}>
				<div data-wallet-body>
					<div {...stylex.props(s.searchHead)}>
						<span data-wallet-glide {...stylex.props(s.searchIcon)}>
							<IconSearch {...stylex.props(s.glyph16)} />
						</span>
						<input
							data-wallet-glide
							aria-label={props.placeholder ?? 'Search'}
							value={value()}
							onInput={(event) => {
								setValue(event.currentTarget.value)
								props.onChange?.(event.currentTarget.value)
							}}
							onKeyDown={(event) => {
								if (event.key === 'Enter' && value().trim())
									submit(value().trim())
							}}
							placeholder={props.placeholder ?? 'Search'}
							{...stylex.props(s.searchInput)}
						/>
					</div>
					<div {...stylex.props(s.divider)} />
					<Show
						when={filtered().length > 0}
						fallback={
							<div {...stylex.props(s.empty)}>
								<IconSearch {...stylex.props(s.emptyIcon)} />
								<p {...stylex.props(s.emptyText)}>
									{query() ? 'No matches' : 'No recent searches'}
								</p>
							</div>
						}
					>
						<ScrollArea styles={[s.scroll, s.searchList]}>
							<ScrollAreaViewport styles={s.scrollViewport}>
								<ScrollAreaContent>
									<ul {...stylex.props(s.list, !armed() && s.unarmed)}>
										<For each={filtered()}>
											{(term) => (
												<li data-wallet-item>
													<button
														type="button"
														onClick={() => {
															setValue(term)
															props.onChange?.(term)
															submit(term)
														}}
														{...stylex.props(s.term, armed() && s.rowHover)}
													>
														<IconRotateCcwClock
															{...stylex.props(s.glyph16, s.searchIcon)}
														/>
														<span {...stylex.props(s.termText)}>{term}</span>
													</button>
												</li>
											)}
										</For>
									</ul>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</Show>
				</div>
			</div>
		</div>
	)
}
function BalanceDelta(props: { balance: number; initialChange?: number }) {
	let previous = untrack(() => props.balance),
		sequence = 0
	const [delta, setDelta] = createSignal(
		untrack(() =>
			props.initialChange ? { id: 0, amount: props.initialChange } : null,
		),
	)
	createEffect(
		() => props.balance,
		(balance) => {
			const amount = balance - previous
			previous = balance
			if (amount !== 0) setDelta({ id: ++sequence, amount })
		},
	)
	return (
		<div {...stylex.props(s.deltaRoot)}>
			<Show when={delta()}>{(value) => <DeltaPill value={value()} />}</Show>
		</div>
	)
}
function DeltaPill(props: { value: { id: number; amount: number } }) {
	const [display, setDisplay] = createSignal(untrack(() => props.value)),
		attach = motion((root: HTMLElement) =>
			attachWalletDelta(root, {
				onDisplay: () => setDisplay(untrack(() => props.value)),
			}),
		),
		up = () => display().amount > 0
	return (
		<span
			ref={attach}
			data-delta-key={props.value.id}
			{...stylex.props(s.delta, up() ? s.up : s.down)}
		>
			<Show
				when={up()}
				fallback={<IconTrendingDown {...stylex.props(s.glyph14)} />}
			>
				<IconTrendingUp {...stylex.props(s.glyph14)} />
			</Show>
			{up() ? '+' : '-'}$
			{Math.abs(display().amount).toLocaleString(undefined, {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			})}
		</span>
	)
}
export function WalletCard(props: WalletCardProps) {
	const [id, setId] = createSignal(
			untrack(() => props.defaultAccountId ?? props.accounts[0]?.id),
		),
		[hidden, setHidden] = createSignal(
			untrack(() => props.defaultBalanceHidden ?? false),
		),
		active = () =>
			props.accounts.find(
				(account) => account.id === (props.accountId ?? id()),
			) ?? props.accounts[0],
		shown = () =>
			`${props.balancePrefix ?? '$'}${props.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
		ping = motion(attachWalletPing),
		attrs = () => stylex.props(s.root)
	const actions = [
		{ label: 'Send', icon: IconArrowUp, run: () => props.onSend?.() },
		{
			label: 'Deposit',
			icon: IconArrowDownToLine,
			run: () => props.onDeposit?.(),
		},
		{ label: 'Swap', icon: IconRepeat, run: () => props.onSwap?.() },
		{ label: 'Buy', icon: IconCreditCard, run: () => props.onBuy?.() },
	]
	return (
		<div {...attrs()} class={[attrs().class, props.class]}>
			<div data-wallet-header {...stylex.props(s.header)}>
				<AccountSwitcher
					accounts={props.accounts}
					active={active()}
					onSelect={(next) => {
						if (props.accountId === undefined) setId(next)
						props.onAccountChange?.(next)
					}}
				/>
				<div {...stylex.props(s.headerActions)}>
					<SearchBar
						placeholder={props.searchPlaceholder}
						recent={props.searchRecent}
						onChange={props.onSearchChange}
						onSubmit={props.onSearchSubmit}
					/>
					{/* The dot sits beside the icon-only Button: Button content is
					    its glyph only, so the badge is positioned over the wrapper. */}
					<span {...stylex.props(s.bell)}>
						<button
							type="button"
							onClick={() => props.onNotifications?.()}
							aria-label="Notifications"
							{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
						>
							<IconBell {...buttonStyle().icon()} />
						</button>
						<Show when={props.hasNotifications}>
							<span {...stylex.props(s.notification)}>
								<span ref={ping} {...stylex.props(s.ping)} />
								<span {...stylex.props(s.dot)} />
							</span>
						</Show>
					</span>
				</div>
			</div>
			<div {...stylex.props(s.balance)}>
				<div {...stylex.props(s.balanceLabel)}>
					<p {...stylex.props(s.balanceTitle)}>Balance</p>
					<button
						type="button"
						onClick={() => setHidden((value) => !value)}
						aria-label={hidden() ? 'Show balance' : 'Hide balance'}
						aria-pressed={hidden() ? 'true' : 'false'}
						{...stylex.props(s.eye)}
					>
						<Show
							when={hidden()}
							fallback={<IconEye {...stylex.props(s.glyph14)} />}
						>
							<IconEyeOff {...stylex.props(s.glyph14)} />
						</Show>
					</button>
				</div>
				<ActionSwapText
					value={hidden() ? 'hidden' : shown()}
					animation="cascade"
					class={stylex.props(s.balanceValue).class}
				>
					{hidden() ? '*******' : shown()}
				</ActionSwapText>
				<Show
					when={!hidden()}
					fallback={
						<div {...stylex.props(s.deltaRoot)}>
							<span {...stylex.props(s.mask)}>*****</span>
						</div>
					}
				>
					<BalanceDelta
						balance={props.balance}
						initialChange={props.defaultChange}
					/>
				</Show>
			</div>
			<div {...stylex.props(s.actions)}>
				<For each={actions}>
					{(action) => {
						const press = compactPress(0.94)
						return (
							<button
								type="button"
								ref={press}
								onClick={action.run}
								{...stylex.props(s.action)}
							>
								<span {...stylex.props(s.actionCircle)}>
									<action.icon {...stylex.props(s.glyph20)} />
								</span>
								<span {...stylex.props(s.actionLabel)}>{action.label}</span>
							</button>
						)
					}}
				</For>
			</div>
		</div>
	)
}
