// Derived from beUI prediction-market.tsx. Quotes are display calculations, not trade execution.
export type PredictionMarketMode = 'buy' | 'sell'

export type PredictionMarketOutcome = {
	id: string
	label: string
	price: number
}

export type PredictionMarketOrderValue = {
	mode: PredictionMarketMode
	outcomeId: string
	amount: string
}

export type PredictionMarketQuote = {
	valid: boolean
	amount: number
	price: number
	shares: number
	payout: number
	error?: string
}

export type PredictionMarketClassNames = {
	root?: string
	header?: string
	tabs?: string
	outcomes?: string
	amount?: string
	chips?: string
	footer?: string
	action?: string
}

export interface PredictionMarketProps {
	outcomes?: PredictionMarketOutcome[]
	value?: PredictionMarketOrderValue
	defaultValue?: Partial<PredictionMarketOrderValue>
	onValueChange?: (value: PredictionMarketOrderValue) => void
	onTrade?: (
		order: PredictionMarketOrderValue,
		quote: PredictionMarketQuote,
	) => void
	onSignIn?: () => void
	authenticated?: boolean
	orderTypeLabel?: string
	balance?: number
	positions?: Record<string, number>
	quickAmounts?: number[]
	minTrade?: number
	class?: string
	classNames?: PredictionMarketClassNames
}

export function sanitizeAmount(value: string) {
	const normalized = value.replace(/[^\d.]/g, '')
	const [whole, ...decimalParts] = normalized.split('.')
	const decimal = decimalParts.join('')
	if (decimalParts.length === 0) return whole
	return `${whole}.${decimal.slice(0, 2)}`
}

export function parseAmount(value: string) {
	return Number(value) || 0
}

export function formatCurrency(value: number, maximumFractionDigits = 2) {
	return new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD',
		maximumFractionDigits,
	}).format(value)
}

export function formatCompactCurrency(value: number) {
	return value >= 100
		? formatCurrency(value, 0)
		: formatCurrency(value, value % 1 === 0 ? 0 : 2)
}

export function formatCents(value: number) {
	const cents = value * 100
	const precision = Number.isInteger(cents) ? 0 : 1
	return `${cents.toFixed(precision)}¢`
}

export function buildQuote({
	order,
	outcome,
	balance,
	position,
	minTrade,
}: {
	order: PredictionMarketOrderValue
	outcome: PredictionMarketOutcome
	balance: number
	position: number
	minTrade: number
}): PredictionMarketQuote {
	const amount = parseAmount(order.amount)
	const price = Math.max(0.01, Math.min(0.99, outcome.price))
	const shares = order.mode === 'buy' ? amount / price : amount
	const payout = order.mode === 'buy' ? shares : amount * price

	if (amount <= 0) {
		return {
			valid: false,
			amount,
			price,
			shares: 0,
			payout: 0,
			error: 'Enter an amount',
		}
	}

	if (order.mode === 'buy' && amount < minTrade) {
		return {
			valid: false,
			amount,
			price,
			shares,
			payout,
			error: `Minimum ${formatCompactCurrency(minTrade)}`,
		}
	}

	if (order.mode === 'buy' && amount > balance) {
		return {
			valid: false,
			amount,
			price,
			shares,
			payout,
			error: 'Insufficient balance',
		}
	}

	if (order.mode === 'sell' && amount > position) {
		return {
			valid: false,
			amount,
			price,
			shares,
			payout,
			error: 'Not enough shares',
		}
	}

	return {
		valid: true,
		amount,
		price,
		shares,
		payout,
	}
}

export function keyedAmountChars(value: string) {
	const seen = new Map<string, number>()
	return value.split('').map((char) => {
		const count = seen.get(char) ?? 0
		seen.set(char, count + 1)
		return { id: `${char}-${count}`, char }
	})
}
