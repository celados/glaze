import { Avatar } from '@celados/glaze/avatar'
import { createSignal } from 'solid-js'

const photo = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6B97FF"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/></svg>',
)}`

export default function AvatarButton() {
	const [opened, setOpened] = createSignal(0)
	return (
		<>
			<Avatar
				name="Open profile"
				src={photo}
				render={(props) => <button {...props} type="button" />}
				onClick={() => setOpened((n) => n + 1)}
			/>
			<span>Opened {opened()} times</span>
		</>
	)
}
