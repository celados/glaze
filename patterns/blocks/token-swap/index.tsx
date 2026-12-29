import {
	IconArrowDownUp,
	IconCheck,
	IconChevronDown,
	IconLoaderCircle,
	IconSearch,
	IconSend,
	IconSettings,
	IconWallet,
	IconX,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
} from '@ui-sdk/solid/dialog'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	Show,
	untrack,
} from 'solid-js'

import type { Chain, Token, TokenSide } from './types'

import { compactPress } from '../../shared/compact-motion'
import { CHAINS, TOKENS } from './data'
import {
	attachSwapDestination,
	attachSwapFlip,
	attachSwapQuote,
	attachSwapWait,
} from './motion'
import { swapStyles as s } from './styles'
import {
	formatAmount,
	isValidAddress,
	sanitizeAmount,
	truncateAddress,
} from './utils'
export type { Chain, Token }
export { SWAP_DRAWER_EASE } from './motion'
export type MultiChainSwapProps = {
	chains?: Chain[]
	tokens?: Token[]
	defaultFromId?: string
	defaultToId?: string
	class?: string
}
function TokenDot(props: { token: Token; chain: Chain; size?: number }) {
	const size = () => props.size ?? 28
	return (
		<span {...stylex.attrs(s.token, s.size(size()))}>
			<span {...stylex.attrs(s.tokenMain)}>
				{props.token.symbol.slice(0, 2)}
			</span>
			<span
				{...stylex.attrs(s.tokenChain, s.size(size() * 0.42))}
				class={[
					stylex.attrs(s.tokenChain, s.size(size() * 0.42)).class,
					props.chain.tone,
				]}
			>
				{props.chain.symbol}
			</span>
		</span>
	)
}
function Field(props: {
	side: TokenSide
	token: Token
	chain: Chain
	amount: string
	onAmount?: (value: string) => void
	quoting: boolean
	onOpen: (trigger: HTMLButtonElement) => void
}) {
	const id = createUniqueId(),
		attach = motion(attachSwapQuote),
		editable = () => props.side === 'from'
	return (
		<div {...stylex.attrs(s.field)}>
			<label for={id} {...stylex.attrs(s.fieldLabel)}>
				{editable() ? 'You pay' : 'You get'}
			</label>
			<div {...stylex.attrs(s.fieldRow)}>
				<div {...stylex.attrs(s.grow)}>
					<Show
						when={editable()}
						fallback={
							<div
								ref={attach}
								data-quoting={String(props.quoting)}
								{...stylex.attrs(s.output)}
							>
								<span data-swap-quote-value {...stylex.attrs(s.foreground)}>
									{props.amount || '0'}
								</span>
								<span data-swap-spinner>
									<IconLoaderCircle {...stylex.attrs(s.glyph16, s.muted)} />
								</span>
							</div>
						}
					>
						<input
							id={id}
							inputmode="decimal"
							value={props.amount}
							onInput={(event) => {
								const next = sanitizeAmount(event.currentTarget.value)
								// An unchanged sanitized value will not schedule a reactive DOM write.
								event.currentTarget.value = next
								props.onAmount?.(next)
							}}
							placeholder="0"
							{...stylex.attrs(s.amount)}
						/>
					</Show>
					<p {...stylex.attrs(s.usd)}>
						≈ $
						{formatAmount(
							(Number(props.amount) || 0) * (props.token.usd ?? 0),
							2,
						)}
					</p>
				</div>
				<button
					type="button"
					aria-label={`Select ${props.side} token: ${props.token.symbol}`}
					onClick={(event) => props.onOpen(event.currentTarget)}
					{...stylex.attrs(s.tokenButton)}
				>
					<TokenDot token={props.token} chain={props.chain} />
					<span>{props.token.symbol}</span>
					<IconChevronDown {...stylex.attrs(s.glyph14, s.muted)} />
				</button>
			</div>
			<div {...stylex.attrs(s.fieldFooter)}>
				<span {...stylex.attrs(s.inline)}>
					<IconWallet {...stylex.attrs(s.glyph12)} />
					<span {...stylex.attrs(s.tabular)}>
						{props.token.balance ? formatAmount(props.token.balance) : '0.00'}
					</span>
					<span>· {props.chain.name}</span>
				</span>
				<Show when={editable() && props.token.balance}>
					<button
						type="button"
						onClick={() => props.onAmount?.(String(props.token.balance))}
						{...stylex.attrs(s.max)}
					>
						Max
					</button>
				</Show>
			</div>
		</div>
	)
}
function AddressStatus(props: { address: string; clear: () => void }) {
	const key = () =>
			!props.address
				? 'empty'
				: isValidAddress(props.address)
					? 'check'
					: 'clear',
		[display, setDisplay] = createSignal(untrack(key)),
		attach = motion((root: HTMLElement) =>
			attachSwapWait(root, {
				display: () => setDisplay(untrack(key)),
				scale: true,
			}),
		)
	return (
		<span
			ref={attach}
			data-swap-key={key()}
			data-empty={String(!props.address)}
		>
			<Show
				when={display() === 'check'}
				fallback={
					<button
						type="button"
						onClick={props.clear}
						aria-label="Clear address"
						tabindex={props.address && !isValidAddress(props.address) ? 0 : -1}
						{...stylex.attrs(s.clear)}
					>
						<IconX {...stylex.attrs(s.glyph14)} />
					</button>
				}
			>
				<IconCheck {...stylex.attrs(s.glyph14, s.valid)} />
			</Show>
		</span>
	)
}
function Destination(props: {
	show: boolean
	toggle: () => void
	address: string
	onAddress: (value: string) => void
}) {
	const attach = motion(attachSwapDestination),
		invalid = () => props.address.length > 0 && !isValidAddress(props.address)
	return (
		<div
			ref={attach}
			data-open={String(props.show)}
			{...stylex.attrs(s.destination)}
		>
			<button
				type="button"
				onClick={() => props.toggle?.()}
				aria-expanded={props.show ? 'true' : 'false'}
				{...stylex.attrs(s.destTrigger)}
			>
				<span {...stylex.attrs(s.destLabel)}>
					<IconSend {...stylex.attrs(s.glyph14)} />
					<span>
						{props.show && props.address && isValidAddress(props.address)
							? `To: ${truncateAddress(props.address)}`
							: 'Send to different address'}
					</span>
				</span>
				<span data-swap-dest-chevron {...stylex.attrs(s.destChevron)}>
					<IconChevronDown {...stylex.attrs(s.glyph14)} />
				</span>
			</button>
			<div data-swap-destination {...stylex.attrs(s.destCollapse)}>
				<div {...stylex.attrs(s.destBody)}>
					<div {...stylex.attrs(s.destControl, invalid() && s.invalid)}>
						<input
							value={props.address}
							onInput={(event) =>
								props.onAddress(event.currentTarget.value.trim())
							}
							placeholder="0x... or name.eth"
							aria-label="Destination address"
							spellcheck="false"
							{...stylex.attrs(s.destInput)}
						/>
						<AddressStatus
							address={props.address}
							clear={() => props.onAddress('')}
						/>
					</div>
				</div>
			</div>
		</div>
	)
}
function ActionButton(props: {
	from: Token
	to: Token
	amount: number
	address: string
}) {
	const noAmount = () => props.amount <= 0,
		over = () =>
			props.from.balance !== undefined && props.amount > props.from.balance,
		disabled = () => noAmount() || over(),
		label = () =>
			noAmount()
				? 'Enter an amount'
				: over()
					? `Insufficient ${props.from.symbol}`
					: props.address && isValidAddress(props.address)
						? `Swap + Send to ${truncateAddress(props.address)}`
						: `Swap ${props.from.symbol} → ${props.to.symbol}`,
		[display, setDisplay] = createSignal(untrack(label)),
		attach = motion((root: HTMLElement) =>
			attachSwapWait(root, { display: () => setDisplay(untrack(label)) }),
		),
		press = compactPress(0.97)
	return (
		<button
			type="button"
			ref={press}
			disabled={disabled()}
			{...stylex.attrs(s.action, disabled() && s.disabled)}
		>
			<span ref={attach} data-swap-key={label()}>
				{display()}
			</span>
		</button>
	)
}
function TokenPicker(props: {
	open: boolean
	side: TokenSide
	chains: Chain[]
	tokens: Token[]
	selectedId: string
	onPick: (id: string) => void
	onClose: () => void
	finalFocus: () => HTMLButtonElement | undefined
}) {
	const [chain, setChain] = createSignal('all'),
		[query, setQuery] = createSignal(''),
		chainById = createMemo(
			() => new Map(props.chains.map((chain) => [chain.id, chain])),
		),
		popular = createMemo(() =>
			props.tokens.filter((token) => token.popular).slice(0, 6),
		),
		filtered = createMemo(() => {
			const needle = query().trim().toLowerCase()
			return props.tokens.filter((token) => {
				if (chain() !== 'all' && token.chainId !== chain()) return false
				return (
					!needle ||
					[
						token.symbol,
						token.name,
						chainById().get(token.chainId)?.name,
						token.address,
					].some((value) => value?.toLowerCase().includes(needle))
				)
			})
		})
	let search: HTMLInputElement | undefined
	createEffect(
		() => props.open,
		(open) => {
			if (open) setQuery('')
		},
	)
	return (
		<Dialog
			open={props.open}
			onOpenChange={(open) => {
				if (!open) props.onClose()
			}}
			modal="trap-focus"
			closeOnOutsidePress={false}
		>
			<DialogBackdrop
				{...stylex.attrs(s.backdrop)}
				onClick={() => props.onClose()}
			/>
			<DialogContent
				inline
				initialFocus={() => search}
				finalFocus={props.finalFocus}
				aria-label={`Select ${props.side === 'from' ? 'from' : 'to'} token`}
				{...stylex.attrs(s.sheet)}
			>
				<div {...stylex.attrs(s.handleSlot)}>
					<span {...stylex.attrs(s.handle)} />
				</div>
				<div {...stylex.attrs(s.search)}>
					<IconSearch {...stylex.attrs(s.glyph16, s.searchIcon)} />
					<input
						ref={(element) => (search = element)}
						value={query()}
						onInput={(event) => setQuery(event.currentTarget.value)}
						placeholder="Search name or paste address"
						aria-label="Search name or paste address"
						{...stylex.attrs(s.searchInput)}
					/>
					<DialogClose aria-label="Close" {...stylex.attrs(s.close)}>
						<IconX {...stylex.attrs(s.glyph14)} />
					</DialogClose>
				</div>
				<div {...stylex.attrs(s.chips)}>
					<button
						type="button"
						aria-pressed={chain() === 'all' ? 'true' : 'false'}
						title="All"
						onClick={() => setChain('all')}
						{...stylex.attrs(
							s.chip,
							s.chipAll,
							chain() === 'all' && s.chipActive,
						)}
					>
						All
					</button>
					<For each={props.chains}>
						{(entry) => (
							<button
								type="button"
								aria-label={entry.name}
								aria-pressed={chain() === entry.id ? 'true' : 'false'}
								title={entry.name}
								onClick={() => setChain(entry.id)}
								{...stylex.attrs(
									s.chip,
									s.chipIcon,
									chain() === entry.id && s.chipActive,
								)}
							>
								<span
									{...stylex.attrs(s.chain, s.size(20))}
									class={[stylex.attrs(s.chain, s.size(20)).class, entry.tone]}
								>
									{entry.symbol}
								</span>
							</button>
						)}
					</For>
				</div>
				<ScrollArea styles={s.resultsScroll}>
					<ScrollAreaViewport styles={s.resultsViewport}>
						<ScrollAreaContent styles={s.results}>
							<Show when={!query() && chain() === 'all'}>
								<p {...stylex.attrs(s.sectionLabel, s.popularTitle)}>
									Most popular
								</p>
								<div {...stylex.attrs(s.popular)}>
									<For each={popular()}>
										{(token) => (
											<Show when={chainById().get(token.chainId)}>
												{(chain) => (
													<button
														type="button"
														onClick={() => props.onPick(token.id)}
														{...stylex.attrs(s.popularButton)}
													>
														<TokenDot token={token} chain={chain()} size={22} />
														{token.symbol}
													</button>
												)}
											</Show>
										)}
									</For>
								</div>
							</Show>
							<p {...stylex.attrs(s.sectionLabel)}>
								{query()
									? 'Results'
									: chain() === 'all'
										? 'Trending'
										: 'Tokens'}
							</p>
							<ul {...stylex.attrs(s.tokenList)}>
								<Show when={filtered().length === 0}>
									<li {...stylex.attrs(s.empty)}>No tokens found</li>
								</Show>
								<For each={filtered()}>
									{(token) => (
										<Show when={chainById().get(token.chainId)}>
											{(chain) => (
												<li>
													<button
														type="button"
														onClick={() => props.onPick(token.id)}
														{...stylex.attrs(
															s.tokenRow,
															token.id === props.selectedId && s.activeToken,
														)}
													>
														<span {...stylex.attrs(s.tokenLeading)}>
															<TokenDot
																token={token}
																chain={chain()}
																size={32}
															/>
															<span {...stylex.attrs(s.tokenText)}>
																<span {...stylex.attrs(s.tokenName)}>
																	{token.name}
																</span>
																<span {...stylex.attrs(s.tokenSymbol)}>
																	{token.symbol}
																</span>
															</span>
														</span>
														<span {...stylex.attrs(s.tokenTrailing)}>
															{token.address ??
																(token.balance
																	? formatAmount(token.balance)
																	: '')}
														</span>
													</button>
												</li>
											)}
										</Show>
									)}
								</For>
							</ul>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</DialogContent>
		</Dialog>
	)
}
export function MultiChainSwap(props: MultiChainSwapProps) {
	const chains = () => props.chains ?? CHAINS,
		tokens = () => props.tokens ?? TOKENS,
		[fromId, setFrom] = createSignal(
			untrack(() => props.defaultFromId ?? 'eth-eth'),
		),
		[toId, setTo] = createSignal(untrack(() => props.defaultToId ?? 'sol-sol')),
		[amount, setAmount] = createSignal('1'),
		[rotation, setRotation] = createSignal(0),
		[quoting, setQuoting] = createSignal(false),
		[picking, setPicking] = createSignal<TokenSide | null>(null),
		[showDest, setShowDest] = createSignal(false),
		[address, setAddress] = createSignal(''),
		from = () => {
			const token = tokens().find((token) => token.id === fromId())
			if (!token) throw Error(`Unknown token id: ${fromId()}`)
			return token
		},
		to = () => {
			const token = tokens().find((token) => token.id === toId())
			if (!token) throw Error(`Unknown token id: ${toId()}`)
			return token
		},
		findChain = (id: string) => {
			const chain = chains().find((chain) => chain.id === id)
			if (!chain) throw Error(`Unknown chain id: ${id}`)
			return chain
		},
		numeric = () => Number(amount()) || 0,
		rate = () => (from().usd && to().usd ? from().usd! / to().usd! : 1),
		output = () => numeric() * rate(),
		flip = motion(attachSwapFlip),
		quote = motion(attachSwapQuote)
	createEffect(
		() => `${numeric()}:${fromId()}:${toId()}`,
		() => {
			if (untrack(numeric) === 0) {
				setQuoting(false)
				return
			}
			setQuoting(true)
			const timer = setTimeout(() => setQuoting(false), 450)
			return () => clearTimeout(timer)
		},
	)
	const pickerSide = createMemo(
		(previous: TokenSide = 'from') => picking() ?? previous,
	)
	let pickerTrigger: HTMLButtonElement | undefined
	const openPicker = (side: TokenSide, trigger: HTMLButtonElement) => {
		pickerTrigger = trigger
		setPicking(side)
	}
	const pick = (id: string) => {
		if (picking() === 'from') {
			if (id === toId()) setTo(fromId())
			setFrom(id)
		} else if (picking() === 'to') {
			if (id === fromId()) setFrom(toId())
			setTo(id)
		}
		setPicking(null)
	}
	const attrs = () => stylex.attrs(s.root)
	return (
		<div {...attrs()} class={[attrs().class, props.class]}>
			<div inert={picking() !== null}>
				<div {...stylex.attrs(s.header)}>
					<span {...stylex.attrs(s.title)}>Swap</span>
					<button
						type="button"
						aria-label="Settings"
						{...stylex.attrs(s.settings)}
					>
						<IconSettings {...stylex.attrs(s.glyph16)} />
					</button>
				</div>
				<div {...stylex.attrs(s.body)}>
					<Field
						side="from"
						token={from()}
						chain={findChain(from().chainId)}
						amount={amount()}
						onAmount={setAmount}
						quoting={false}
						onOpen={(trigger) => openPicker('from', trigger)}
					/>
					<div {...stylex.attrs(s.flipSlot)}>
						<button
							ref={flip}
							data-rotation={rotation()}
							type="button"
							aria-label="Reverse direction"
							onClick={() => {
								const old = fromId()
								setRotation((value) => value + 180)
								setFrom(toId())
								setTo(old)
							}}
							{...stylex.attrs(s.flip)}
						>
							<IconArrowDownUp {...stylex.attrs(s.glyph14)} />
						</button>
					</div>
					<Field
						side="to"
						token={to()}
						chain={findChain(to().chainId)}
						amount={output() > 0 ? formatAmount(output()) : ''}
						quoting={quoting()}
						onOpen={(trigger) => openPicker('to', trigger)}
					/>
					<div {...stylex.attrs(s.quote)}>
						<span {...stylex.attrs(s.muted)}>Rate</span>
						<span
							ref={quote}
							data-quoting={String(quoting())}
							{...stylex.attrs(s.right, s.tabular)}
						>
							<Show when={!quoting()}>
								<span>
									1 {from().symbol} ≈ {formatAmount(rate())} {to().symbol}
								</span>
							</Show>
							<span data-swap-spinner>
								<IconLoaderCircle {...stylex.attrs(s.quoteSpinner)} />
							</span>
						</span>
						<span {...stylex.attrs(s.muted)}>Network fee</span>
						<span {...stylex.attrs(s.right, s.tabular)}>$0.42</span>
						<span {...stylex.attrs(s.muted)}>Slippage</span>
						<span {...stylex.attrs(s.right, s.tabular)}>0.50%</span>
						<span {...stylex.attrs(s.muted)}>ETA</span>
						<span {...stylex.attrs(s.right)}>≈ 24s</span>
					</div>
					<Destination
						show={showDest()}
						toggle={() => {
							if (showDest()) setAddress('')
							setShowDest((value) => !value)
						}}
						address={address()}
						onAddress={setAddress}
					/>
					<ActionButton
						from={from()}
						to={to()}
						amount={numeric()}
						address={address()}
					/>
				</div>
			</div>
			<TokenPicker
				open={picking() !== null}
				side={pickerSide()}
				chains={chains()}
				tokens={tokens()}
				selectedId={pickerSide() === 'from' ? fromId() : toId()}
				onPick={pick}
				onClose={() => setPicking(null)}
				finalFocus={() => pickerTrigger}
			/>
		</div>
	)
}
