import { IconGlobe } from '@celados/glaze/icons'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

export default function SelectIconOnly() {
	const [language, setLanguage] = createSignal<string | null>('en')
	return (
		<Select
			items={[
				{ value: 'en', label: 'English' },
				{ value: 'zh', label: '中文' },
				{ value: 'ja', label: '日本語' },
				{ value: 'es', label: 'Español' },
			]}
			value={language()}
			onValueChange={setLanguage}
		>
			<SelectTrigger
				iconOnly
				variant="borderless"
				icon={IconGlobe}
				aria-label="Language"
			/>
			<SelectContent />
		</Select>
	)
}
