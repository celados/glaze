import { Separator } from '../../../../src/components/separator'

export const claim = '[data-slot="separator"]'

export function Fixture() {
	return (
		<section data-testid="separators" style={{ display: 'flex', gap: '8px' }}>
			<span>Server above</span>
			<Separator orientation="vertical" />
			<Separator decorative />
		</section>
	)
}
