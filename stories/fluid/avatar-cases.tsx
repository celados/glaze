import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Avatar } from '../../src/components/avatar'
import { size } from '../../src/styles/tokens.stylex'
import { avatarStyle } from '../../src/stylex/avatar'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Avatar on UI SDK (docs/ui-sdk-migration/components/avatar.md): each case is
// one of UI SDK's documented states with Glaze's look. The pictures are data
// URLs, so the stories load offline.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** A picture: a soft gradient tile, as a data URL. */
export const photo = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6B97FF"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/></svg>',
)}`
/** A source that never loads. */
export const broken = 'data:image/png;base64,broken'

/** The three sizes, with a picture and with initials. */
export function AvatarSizes() {
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<Avatar size="sm" name="Ada Lovelace" src={photo} />
				<Avatar size="md" name="Grace Hopper" src={photo} />
				<Avatar size="lg" name="Alan Turing" src={photo} />
			</div>
			<div {...stylex.props(s.row)}>
				<Avatar size="sm" name="Ada Lovelace" />
				<Avatar size="md" name="Grace Hopper" />
				<Avatar size="lg" name="Alan Turing" />
			</div>
		</div>
	)
}

/** No picture, and a picture that fails: the initials, the name readable. */
export function AvatarFallback() {
	const [status, setStatus] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<div data-testid="avatar-fallbacks" {...stylex.props(s.row)}>
				<Avatar name="Margaret Hamilton" />
				<Avatar
					name="Broken Image"
					src={broken}
					onLoadingStatusChange={(next) => setStatus(next)}
				/>
				<Avatar name="Custom" initials="C" />
			</div>
			<Readout name="status">{status()}</Readout>
		</div>
	)
}

/** A failed picture recovers when its source changes to one that loads. */
export function AvatarRecovery() {
	const [src, setSrc] = createSignal(broken)
	return (
		<div {...stylex.props(s.row)}>
			<Avatar name="Katherine Johnson" src={src()} />
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setSrc(src() === broken ? photo : broken)}
			>
				Swap picture
			</button>
		</div>
	)
}

/** A group overlaps its avatars and counts the rest. */
export function AvatarGroup() {
	const a = avatarStyle()
	return (
		<div role="group" aria-label="Reviewers" {...a.group()}>
			<Avatar stacked name="Ada Lovelace" src={photo} />
			<Avatar stacked name="Grace Hopper" />
			<Avatar stacked name="Alan Turing" color="info" />
			<Avatar stacked name="3 more" initials="+3" />
		</div>
	)
}

/** Each accent's tinted initials tile. */
export function AvatarToned() {
	return (
		<div {...stylex.props(s.row)}>
			<Avatar name="Gray Tile" />
			<Avatar name="Info Tile" color="info" />
			<Avatar name="Success Tile" color="success" />
			<Avatar name="Danger Tile" color="danger" />
		</div>
	)
}

/** An avatar that acts: rendered as a button, named while the image loads. */
export function AvatarInteractive() {
	const [opened, setOpened] = createSignal(0)
	return (
		<div {...stylex.props(s.row)}>
			<Avatar
				name="Open profile"
				src={photo}
				render={(props) => <button {...props} type="button" />}
				onClick={() => setOpened(opened() + 1)}
			/>
			<Readout name="opened">{String(opened())}</Readout>
		</div>
	)
}
