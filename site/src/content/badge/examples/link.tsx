import { badge } from '@celados/glaze/stylex/badge'

export default function BadgeLink() {
	const b = badge({ variant: 'dot', color: 'success' })
	return (
		<a href="#changelog" {...b.root()}>
			<span {...b.dot()} />
			<span {...b.label()}>v2.4.1 released</span>
		</a>
	)
}
