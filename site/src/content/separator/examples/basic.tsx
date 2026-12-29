import { Separator } from '@celados/glaze/separator'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 12, width: 320 },
	name: { margin: 0, fontSize: size.subtitle, fontWeight: 600 },
	hint: { margin: 0, color: colors.mutedForeground, fontSize: size.caption },
	text: { margin: 0 },
})

export default function SeparatorBasic() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<div>
				<h3 {...stylex.attrs(s.name)}>Hollis Grant</h3>
				<p {...stylex.attrs(s.hint)}>hollis@example.com</p>
			</div>
			<Separator />
			<p {...stylex.attrs(s.text)}>Designs the billing and onboarding flows.</p>
		</div>
	)
}
