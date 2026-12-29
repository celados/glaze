import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import { Badge, type BadgeVariant } from '../../../../src/components/badge'

export const claim = '[data-testid="badges"] > span'

export function Fixture() {
	const [compact, setCompact] = createSignal(false)
	const [variant, setVariant] = createSignal<BadgeVariant>('dot')
	const size = (): SizeName => 'compact'
	const nextVariant = (): BadgeVariant => variant()
	return (
		<section data-testid="badges">
			<Badge variant="solid" color="success" highContrast>
				Deployed
			</Badge>
			<Badge
				data-testid="badge-conditional"
				variant={compact() ? 'ghost' : nextVariant()}
				color={compact() ? 'danger' : 'info'}
				size={compact() ? size() : undefined}
			>
				Beta
			</Badge>
			<Badge variant="ghost" color="accent">
				New
			</Badge>
			<button
				type="button"
				onClick={() => {
					setCompact((value) => !value)
					setVariant('solid')
				}}
			>
				Toggle badge look
			</button>
		</section>
	)
}
