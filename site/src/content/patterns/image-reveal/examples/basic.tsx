import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { ImageReveal } from '~/patterns/effects/image-reveal'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
	},
	frame: { width: 'min(100%, 300px)' },
})

const artwork =
	'data:image/svg+xml,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="680" height="680"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#dfd5c4"/><stop offset="1" stop-color="#9aaea3"/></linearGradient></defs><rect width="680" height="680" fill="url(#a)"/><circle cx="485" cy="190" r="85" fill="#eee9dc"/><path d="M0 580L230 230 420 510 530 340 680 560V680H0" fill="#566d65"/><path d="M0 625L270 445 460 590 680 470V680H0" fill="#293f39"/></svg>',
	)

export default function ImageRevealBasic() {
	const [src, setSrc] = createSignal<string | undefined>()
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.frame)}>
				<ImageReveal
					src={src()}
					preset="organic"
					alt="Layered green mountains beneath a pale sun"
				/>
			</div>
			<Button
				label={src() ? 'Regenerate' : 'Reveal image'}
				onClick={() => setSrc(src() ? undefined : artwork)}
			/>
		</div>
	)
}
