import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const languages = [
	'Auto detect',
	'Albanian (Albania)',
	'Arabic',
	'Bengali',
	'Chinese (Simplified)',
	'Chinese (Traditional)',
	'Czech',
	'Danish',
	'Dutch',
	'English (UK)',
	'English (US)',
	'Finnish',
	'French',
	'German',
	'Greek',
	'Hebrew',
	'Hindi',
	'Hungarian',
	'Indonesian',
	'Italian',
	'Japanese',
	'Korean',
	'Norwegian',
	'Polish',
	'Portuguese (Brazil)',
	'Portuguese (Portugal)',
	'Romanian',
	'Russian',
	'Spanish',
	'Swedish',
	'Thai',
	'Turkish',
	'Ukrainian',
]

export default function MenuSearchable() {
	const [language, setLanguage] = createSignal<string | null>('Auto detect')
	return (
		<Select items={languages} value={language()} onValueChange={setLanguage}>
			<SelectTrigger aria-label="Language" variant="borderless" />
			<SelectContent
				search
				searchLabel="Search languages"
				searchPlaceholder="Search languages"
				emptyText="No languages found"
			/>
		</Select>
	)
}
