import { IconGithub, IconMail, IconMusic } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'

import { Magnetic } from '~/patterns/effects/magnetic'

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 16 },
	icon: { width: 18, height: 18 },
})

export default function MagneticWrapper() {
	return (
		<div {...stylex.props(s.row)}>
			<Magnetic strength={0.5}>
				<button
					type="button"
					aria-label="Mail"
					{...button({ variant: 'secondary', iconOnly: true })}
				>
					<IconMail {...stylex.props(s.icon)} />
				</button>
			</Magnetic>
			<Magnetic strength={0.5}>
				<button
					type="button"
					aria-label="Music"
					{...button({ variant: 'secondary', iconOnly: true })}
				>
					<IconMusic {...stylex.props(s.icon)} />
				</button>
			</Magnetic>
			<Magnetic strength={0.5}>
				<button
					type="button"
					aria-label="GitHub"
					{...button({ variant: 'secondary', iconOnly: true })}
				>
					<IconGithub {...stylex.props(s.icon)} />
				</button>
			</Magnetic>
		</div>
	)
}
