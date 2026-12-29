import type { PageMeta } from '../../types'

export default {
	title: 'Upload Queue',
	description:
		'A drop zone over a queue of uploads, each row with its progress, status, retry and remove.',
	group: 'pattern-blocks',
	upstream: {
		name: 'beUI',
		href: 'https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24/components/motion/file-upload.tsx',
	},
} satisfies PageMeta
