import { IconBanknote, IconChevronDown } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { Tabs, TabsList, TabsTab } from '@celados/glaze/tabs'
import * as stylex from '@stylexjs/stylex'
import {
	createSignal,
	createMemo,
	createEffect,
	createUniqueId,
	flush,
	For,
	Show,
	untrack,
	onCleanup,
} from 'solid-js'

import { StatefulButton } from '../../effects/stateful-button'
import { NumberTicker } from '../../effects/text-motion'
import { attachPredictionAmount, attachPredictionShake } from './motion'
import { predictionStyles as s } from './styles'
import {
	buildQuote,
	parseAmount,
	sanitizeAmount,
	formatCurrency,
	formatCompactCurrency,
	formatCents,
	type PredictionMarketProps,
	type PredictionMarketOrderValue,
	type PredictionMarketOutcome,
	type PredictionMarketQuote,
} from './utils'
export type {
	PredictionMarketProps,
	PredictionMarketOrderValue,
	PredictionMarketOutcome,
	PredictionMarketMode,
	PredictionMarketQuote,
	PredictionMarketClassNames,
} from './utils'
const defaultOutcomes: PredictionMarketOutcome[] = [
		{ id: 'up', label: 'Up', price: 0.09 },
		{ id: 'down', label: 'Down', price: 0.91 },
	],
	defaultPositions: Record<string, number> = { up: 24, down: 16 },
	modes = [
		{ id: 'buy', label: 'Buy' },
		{ id: 'sell', label: 'Sell' },
	] as const
function AmountInput(props: {
	id: string
	value: string
	mode: 'buy' | 'sell'
	disabled: boolean
	onChange: (value: string) => void
}) {
	const size = () => {
			const length = props.value.replace(/\D/g, '').length
			return length >= 10
				? s.amountTen
				: length >= 8
					? s.amountEight
					: length >= 6
						? s.amountSix
						: s.amountBig
		},
		ref = motion(attachPredictionAmount)
	return (
		<div {...stylex.props(s.inputOuter)}>
			<Show when={props.mode === 'buy'}>
				<span aria-hidden="true" {...stylex.props(s.currency, size())}>
					$
				</span>
			</Show>
			<div {...stylex.props(s.inputSlot)}>
				<input
					id={props.id}
					value={props.value}
					disabled={props.disabled}
					onInput={(event) => {
						const value = sanitizeAmount(event.currentTarget.value)
						// The sanitized text is ours to write; an unchanged one keeps the caret.
						if (event.currentTarget.value !== value)
							event.currentTarget.value = value
						props.onChange(value)
						// A controlled parent can reject the edit without a render. Its write
						// is held until the flush, so flush, then restore only a rejection.
						flush()
						if (event.currentTarget.value !== props.value)
							event.currentTarget.value = props.value
					}}
					placeholder="0"
					inputmode="decimal"
					aria-label={props.mode === 'buy' ? 'Amount' : 'Shares'}
					autocomplete="off"
					{...stylex.props(
						s.input,
						size(),
						s.amountChars(String((props.value || '0').length)),
					)}
				/>
				<div
					ref={ref}
					data-amount={props.value}
					aria-hidden="true"
					{...stylex.props(s.amountText, !props.value && s.emptyAmount, size())}
				/>
			</div>
		</div>
	)
}
export function PredictionMarket(props: PredictionMarketProps) {
	const outcomes = () => props.outcomes ?? defaultOutcomes,
		[internal, setInternal] = createSignal<PredictionMarketOrderValue>(
			untrack(() => ({
				mode: props.defaultValue?.mode ?? 'buy',
				outcomeId: props.defaultValue?.outcomeId ?? outcomes()[0]?.id ?? '',
				amount: props.defaultValue?.amount ?? '',
			})),
		),
		order = () => props.value ?? internal(),
		selected = () =>
			outcomes().find((outcome) => outcome.id === order().outcomeId) ??
			outcomes()[0],
		position = () =>
			selected()
				? ((props.positions ?? defaultPositions)[selected()!.id] ?? 0)
				: 0,
		balance = () => props.balance ?? 500
	const quote = createMemo<PredictionMarketQuote>(() =>
		selected()
			? buildQuote({
					order: order(),
					outcome: selected()!,
					balance: balance(),
					position: position(),
					minTrade: props.minTrade ?? 1,
				})
			: {
					valid: false,
					amount: 0,
					price: 0,
					shares: 0,
					payout: 0,
					error: 'No outcomes available',
				},
	)
	const [status, setStatus] = createSignal<'idle' | 'placing' | 'filled'>(
			'idle',
		),
		[shake, setShake] = createSignal(0),
		id = createUniqueId(),
		ref = motion(attachPredictionShake)
	let timeout: ReturnType<typeof setTimeout> | undefined,
		disposed = false
	const clear = () => {
		if (timeout !== undefined) clearTimeout(timeout)
		timeout = undefined
	}
	onCleanup(() => {
		disposed = true
		clear()
	})
	const setOrderValue = (next: Partial<PredictionMarketOrderValue>) => {
		clear()
		setStatus('idle')
		const value = { ...order(), ...next }
		if (props.value === undefined) setInternal(value)
		props.onValueChange?.(value)
	}
	// An external controlled edit invalidates the pending simulated order just like a local edit.
	createEffect(
		() =>
			[
				order().mode,
				order().outcomeId,
				order().amount,
				props.authenticated,
				balance(),
				position(),
				selected()?.price,
			].join('|'),
		() => {
			if (timeout !== undefined) {
				clear()
				setStatus('idle')
			}
		},
	)
	const submit = () => {
		if (props.authenticated === false) {
			props.onSignIn?.()
			return
		}
		if (status() === 'placing') return
		const submittedOrder = { ...order() },
			submittedQuote = quote()
		if (!submittedQuote.valid) {
			setShake((value) => value + 1)
			return
		}
		setStatus('placing')
		timeout = setTimeout(() => {
			timeout = undefined
			if (disposed) return
			setStatus('filled')
			props.onTrade?.(submittedOrder, submittedQuote)
		}, 650)
	}
	const payoutSize = () => {
		const length = formatCurrency(quote().payout).length
		return length >= 16
			? s.payoutSmall
			: length >= 13
				? s.payoutMedium
				: length >= 10
					? s.payoutLarge
					: s.payoutBig
	}
	return (
		<div
			data-prediction-market
			{...stylex.props(s.root)}
			class={[stylex.props(s.root).class, props.class, props.classNames?.root]}
		>
			<div
				{...stylex.props(s.header)}
				class={[stylex.props(s.header).class, props.classNames?.header]}
			>
				<div {...stylex.props(s.headerRow)}>
					<Tabs
						value={order().mode}
						onValueChange={(mode) =>
							mode !== null && setOrderValue({ mode, amount: '' })
						}
						styles={s.modeTabs}
						class={props.classNames?.tabs}
					>
						<TabsList aria-label="Order mode">
							<For each={modes}>
								{(mode) => <TabsTab value={mode.id} label={mode.label} />}
							</For>
						</TabsList>
					</Tabs>
					<button
						type="button"
						disabled={status() === 'placing'}
						{...stylex.props(s.orderType)}
					>
						{props.orderTypeLabel ?? 'Market'}
						<IconChevronDown {...stylex.props(s.icon)} />
					</button>
				</div>
			</div>
			<div {...stylex.props(s.body)}>
				<Tabs
					value={selected()?.id ?? null}
					onValueChange={(outcomeId) =>
						outcomeId !== null && setOrderValue({ outcomeId })
					}
					styles={s.outcomesRoot}
					class={props.classNames?.outcomes}
				>
					<TabsList aria-label="Outcome">
						<For each={outcomes()}>
							{(outcome) => (
								<TabsTab
									value={outcome.id}
									label={`${outcome.label} ${formatCents(outcome.price)}`}
								/>
							)}
						</For>
					</TabsList>
				</Tabs>
				<div
					ref={ref}
					data-shake={shake()}
					{...stylex.props(s.amount)}
					class={[stylex.props(s.amount).class, props.classNames?.amount]}
				>
					<div {...stylex.props(s.amountGroup)}>
						<label for={id} {...stylex.props(s.label)}>
							{order().mode === 'buy' ? 'Amount' : 'Shares'}
						</label>
						<div {...stylex.props(s.inputRow)}>
							<AmountInput
								id={id}
								mode={order().mode}
								value={order().amount}
								disabled={status() === 'placing'}
								onChange={(amount) => setOrderValue({ amount })}
							/>
						</div>
					</div>
					<div
						{...stylex.props(s.chips)}
						class={[stylex.props(s.chips).class, props.classNames?.chips]}
					>
						<For each={props.quickAmounts ?? [10, 50, 100, 500]}>
							{(amount) => (
								<button
									type="button"
									disabled={status() === 'placing'}
									onClick={() =>
										setOrderValue({
											amount: String(parseAmount(order().amount) + amount),
										})
									}
									{...stylex.props(s.chip)}
								>
									+
									{order().mode === 'buy'
										? formatCompactCurrency(amount)
										: amount}
								</button>
							)}
						</For>
						<button
							type="button"
							disabled={status() === 'placing'}
							onClick={() =>
								setOrderValue({
									amount:
										order().mode === 'buy'
											? String(Math.floor(balance()))
											: position().toFixed(position() % 1 === 0 ? 0 : 2),
								})
							}
							{...stylex.props(s.chip)}
						>
							Max
						</button>
					</div>
				</div>
			</div>
			<Show
				when={props.authenticated !== false}
				fallback={
					<div {...stylex.props(s.connectFooter)}>
						<StatefulButton
							state="idle"
							variant="primary"
							onClick={submit}
							styles={[s.action, s.connect]}
							class={props.classNames?.action}
						>
							Connect
						</StatefulButton>
					</div>
				}
			>
				<div
					{...stylex.props(s.footer)}
					class={[stylex.props(s.footer).class, props.classNames?.footer]}
				>
					<div {...stylex.props(s.payoutRow)}>
						<div {...stylex.props(s.payoutCopy)}>
							<div {...stylex.props(s.payoutLabel)}>
								{order().mode === 'buy' ? 'To win' : 'To receive'}
								<IconBanknote {...stylex.props(s.icon, s.green)} />
							</div>
							<p {...stylex.props(s.price)}>
								Avg. Price {formatCents(quote().price)}
							</p>
						</div>
						<NumberTicker
							value={quote().payout * 100}
							startOnView={false}
							duration={0.45}
							stagger={0}
							blur
							class={stylex.props(s.ticker, payoutSize()).class}
							format={(cents) => formatCurrency(cents / 100)}
						/>
					</div>
					<StatefulButton
						state={
							status() === 'placing'
								? 'loading'
								: status() === 'filled'
									? 'success'
									: quote().valid
										? 'idle'
										: 'error'
						}
						variant="primary"
						onClick={submit}
						loadingText="Trading"
						successText="Trade filled"
						errorText={quote().error ?? 'Enter an amount'}
						styles={s.action}
						class={props.classNames?.action}
					>
						Trade
					</StatefulButton>
				</div>
			</Show>
		</div>
	)
}
