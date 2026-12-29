import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { render } from '@solidjs/web'

const languages = [
	{ value: 'system', label: 'Browser default' },
	{ value: 'en', label: 'English' },
]

export function mountPackedSelect(container: HTMLElement) {
	const mount = document.createElement('button')
	mount.type = 'button'
	mount.textContent = 'Mount settings'
	container.append(mount)
	mount.addEventListener(
		'click',
		() => {
			const staged = document.createElement('div')
			// The view renders ahead of the shell's DOM commit. The popup can
			// bind in the connected host before the staged view is inserted.
			render(
				() => (
					<Select items={languages} defaultValue="system" defaultOpen>
						<SelectTrigger aria-label="Packed language" />
						<SelectContent container={container} />
					</Select>
				),
				staged,
			)
			setTimeout(() => container.append(staged), 0)
		},
		{ once: true },
	)
}
