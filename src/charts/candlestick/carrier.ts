// Ported from bklit-tanstack-charts (MIT) migrated/charts/candlestick/carrier.ts at 9bdabac.
// Candlestick layer prop type for CandlestickChart.

export interface CandlestickProps {
	/**
	 * Animate the candles in on entrance.
	 * @default true
	 */
	readonly animate?: boolean
	/**
	 * Fill color of candles that closed at or above their open.
	 * @default "var(--color-emerald-500, oklch(69.6% 0.17 162.48))"
	 */
	readonly positiveFill?: string
	/**
	 * Fill color of candles that closed below their open.
	 * @default "var(--color-red-500, oklch(63.7% 0.237 25.331))"
	 */
	readonly negativeFill?: string
	/**
	 * Opacity of the candles that are not hovered while another candle is hovered.
	 * @default 0.3
	 */
	readonly fadedOpacity?: number
	/**
	 * Dim the candles that are not hovered.
	 * @default true
	 */
	readonly showHoverFade?: boolean
}
