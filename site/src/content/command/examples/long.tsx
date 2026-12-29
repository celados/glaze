import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandList,
} from '@celados/glaze/command'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: 420 },
})

const files = Array.from({ length: 30 }, (_, i) => ({
	value: `file-${i + 1}`,
	label: `Open file ${i + 1}`,
}))

export default function CommandLong() {
	return (
		<div {...stylex.attrs(s.frame)}>
			<Command items={files}>
				<CommandInput aria-label="Search files" placeholder="Search files…" />
				<CommandEmpty>No files.</CommandEmpty>
				<CommandList />
			</Command>
		</div>
	)
}
