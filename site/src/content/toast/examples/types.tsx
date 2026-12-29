import { button } from '@celados/glaze/stylex/button'
import { toast } from '@celados/glaze/toast'

export default function ToastTypes() {
	const secondary = button({ variant: 'secondary' })
	return (
		<>
			<button
				type="button"
				{...secondary}
				onClick={() => toast.success('Changes saved')}
			>
				Success
			</button>
			<button
				type="button"
				{...secondary}
				onClick={() => toast.info('A new version is out')}
			>
				Info
			</button>
			<button
				type="button"
				{...secondary}
				onClick={() => toast.warning('Storage almost full')}
			>
				Warning
			</button>
			<button
				type="button"
				{...secondary}
				onClick={() => toast.error('Upload failed')}
			>
				Error
			</button>
			<button
				type="button"
				{...secondary}
				onClick={() => toast.loading('Uploading…')}
			>
				Loading
			</button>
		</>
	)
}
