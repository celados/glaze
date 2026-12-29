import { avatarStyle } from '@celados/glaze/stylex/avatar'
import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import { Avatar, AvatarFallback, AvatarImage } from '@ui-sdk/solid/avatar'

import { Avatar as GlazeAvatar } from '../../src/components/avatar'
import { size } from '../../src/styles/tokens.stylex'
import { broken, photo } from './avatar-cases'

// "Composed from the layers": avatars built the way an app builds its own,
// from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/avatar`) and the look (`stylex/avatar`), through
// the package subpaths. The pre-bound ones sit beside them;
// tests/storybook/avatar.spec.ts checks that both read alike.

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

function Composed(props: { name: string; src: string }) {
	const a = avatarStyle()
	return (
		<Avatar {...a.root()}>
			<AvatarImage {...a.image()} src={props.src} alt={props.name} />
			<AvatarFallback {...a.fallback()}>
				<span aria-hidden="true">CO</span>
				<span {...a.name()}>{props.name}</span>
			</AvatarFallback>
		</Avatar>
	)
}

export function AvatarComposed() {
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<Composed name="Composed picture" src={photo} />
			<Composed name="Composed broken" src={broken} />
			<GlazeAvatar name="Pre-bound picture" src={photo} />
			<GlazeAvatar name="Pre-bound broken" src={broken} />
		</div>
	)
}
