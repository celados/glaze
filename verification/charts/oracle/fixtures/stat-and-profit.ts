export const initialRequests = 1250
export const updatedRequests = 19847

// Profit/loss series from the Effect UI showcase.
export const profitLossRows = Array.from({ length: 24 }, (_, index) => ({
	date: Date.UTC(2024, 0, index + 1),
	pnl: Math.round(
		Math.sin(index / 2.5) * 800 + Math.cos(index / 6) * 400 + (index - 12) * 15,
	),
}))

export const profitLossGrid = {
	horizontal: false,
	highlightRowValues: [0],
	highlightRowStroke: 'currentColor',
	highlightRowStrokeDasharray: '4,4',
	highlightRowStrokeOpacity: 0.35,
}
