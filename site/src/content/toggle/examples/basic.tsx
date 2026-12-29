import { IconPin, IconStar } from '@celados/glaze/icons'
import { Toggle } from '@celados/glaze/toggle'

export default function ToggleBasic() {
	return (
		<>
			<Toggle label="Pin" icon={IconPin} />
			<Toggle label="Starred" icon={IconStar} defaultPressed />
			<Toggle label="Bold" />
			<Toggle aria-label="Favorite" icon={IconStar} />
		</>
	)
}
