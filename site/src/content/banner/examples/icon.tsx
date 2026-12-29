import { Banner, BannerTitle } from '@celados/glaze/banner'
import { IconBell } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: '100%', maxWidth: 520 },
})

export default function BannerIcon() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Banner icon={IconBell}>
				<BannerTitle>3 new components since your last visit</BannerTitle>
			</Banner>
		</div>
	)
}
