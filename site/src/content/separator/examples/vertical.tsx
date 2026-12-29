import { Separator } from '@celados/glaze/separator'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 16 },
	stat: { display: 'flex', flexDirection: 'column', gap: 2 },
	value: { fontSize: size.subtitle, color: colors.foreground },
	label: { color: colors.mutedForeground, fontSize: size.caption },
})

const stats = [
	['24', 'Projects'],
	['1,280', 'Followers'],
	['312', 'Following'],
] as const

export default function SeparatorVertical() {
	return (
		<div {...stylex.props(s.row)}>
			<For each={stats}>
				{([value, label], index) => (
					<>
						{index() > 0 && <Separator orientation="vertical" />}
						<div {...stylex.props(s.stat)}>
							<span {...stylex.props(s.value)}>{value}</span>
							<span {...stylex.props(s.label)}>{label}</span>
						</div>
					</>
				)}
			</For>
		</div>
	)
}
