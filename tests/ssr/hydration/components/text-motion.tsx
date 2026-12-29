import {
	AnimatedNumber,
	DigitSwap,
	NumberTicker,
} from '../../../../patterns/effects/text-motion'

export const claim = '[data-testid="numbers"] > *'

export function Fixture() {
	return (
		<section data-testid="numbers">
			<AnimatedNumber value={1234} data-testid="animated-number" />
			<NumberTicker value={42} data-testid="number-ticker" />
			<DigitSwap value="$19" data-testid="digit-swap" />
		</section>
	)
}
