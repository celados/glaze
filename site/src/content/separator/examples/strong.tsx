import { Separator } from '@celados/glaze/separator'

export default function SeparatorStrong() {
	return (
		<div style={{ display: 'grid', gap: '12px', width: '320px' }}>
			<span>Hairline</span>
			<Separator />
			<span>Strong</span>
			<Separator strong />
		</div>
	)
}
