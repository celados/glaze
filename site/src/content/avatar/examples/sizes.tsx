import { Avatar } from '@celados/glaze/avatar'

const photo = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6B97FF"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/></svg>',
)}`

export default function AvatarSizes() {
	return (
		<div style={{ display: 'grid', gap: '12px' }}>
			<div style={{ display: 'flex', gap: '12px', 'align-items': 'center' }}>
				<Avatar size="sm" name="Ada Lovelace" src={photo} />
				<Avatar size="md" name="Grace Hopper" src={photo} />
				<Avatar size="lg" name="Alan Turing" src={photo} />
			</div>
			<div style={{ display: 'flex', gap: '12px', 'align-items': 'center' }}>
				<Avatar size="sm" name="Ada Lovelace" />
				<Avatar size="md" name="Grace Hopper" />
				<Avatar size="lg" name="Alan Turing" />
			</div>
		</div>
	)
}
