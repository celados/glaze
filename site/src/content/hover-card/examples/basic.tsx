import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@celados/glaze/hover-card'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	link: { color: colors.foreground, fontVariationSettings: font.semibold },
	profile: { display: 'flex', flexDirection: 'column', gap: 4, width: 240 },
	name: { margin: 0, fontVariationSettings: font.semibold },
	bio: { margin: 0, color: colors.mutedForeground },
})

export default function HoverCardBasic() {
	return (
		<span>
			Reviewed by{' '}
			<HoverCard>
				<HoverCardTrigger href="#hollis" {...stylex.props(s.link)}>
					@hollis
				</HoverCardTrigger>
				<HoverCardContent>
					<div {...stylex.props(s.profile)}>
						<p {...stylex.props(s.name)}>Hollis Grant</p>
						<p {...stylex.props(s.bio)}>
							Design engineer on the payments team.
						</p>
						<a href="#hollis/posts">Posts</a>
					</div>
				</HoverCardContent>
			</HoverCard>
		</span>
	)
}
