import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	body: { display: 'flex', flexDirection: 'column', gap: 8 },
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

export default function PopoverBasic() {
	return (
		<Popover>
			<PopoverTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Add comment
					</button>
				)}
			/>
			<PopoverContent contentStyles={s.body}>
				<PopoverTitle>Add a comment</PopoverTitle>
				<PopoverDescription>Everyone on the file sees it.</PopoverDescription>
				<input aria-label="Comment" placeholder="Looks good" {...input()} />
				<div {...stylex.attrs(s.footer)}>
					<PopoverClose
						render={(props) => (
							<button
								{...props}
								{...button({ variant: 'ghost', size: 'compact' })}
							>
								Cancel
							</button>
						)}
					/>
					<PopoverClose
						render={(props) => (
							<button {...props} {...button({ size: 'compact' })}>
								Comment
							</button>
						)}
					/>
				</div>
			</PopoverContent>
		</Popover>
	)
}
