import { Badge } from '@celados/glaze/badge'

export default function BadgeSizes() {
	return (
		<>
			<Badge color="info">Default</Badge>
			<Badge color="info" size="compact">
				Compact
			</Badge>
			<Badge variant="dot" color="info" size="compact">
				Compact
			</Badge>
		</>
	)
}
