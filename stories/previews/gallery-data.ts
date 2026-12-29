type GalleryItem = {
	id: string
	title: string
	category: string
	image: string
	imageHeight: number
}

export const PAGE_SIZE = 6
export const MAX_ITEMS = 42

const gallerySource = [
	{
		title: 'Soft geometry',
		category: 'Architecture',
		image:
			'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=720&q=80',
		imageHeight: 260,
	},
	{
		title: 'Open horizon',
		category: 'Landscape',
		image:
			'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=720&q=80',
		imageHeight: 190,
	},
	{
		title: 'Working rhythm',
		category: 'Workspace',
		image:
			'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=720&q=80',
		imageHeight: 230,
	},
	{
		title: 'Shared table',
		category: 'Studio',
		image:
			'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=720&q=80',
		imageHeight: 300,
	},
	{
		title: 'In session',
		category: 'People',
		image:
			'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=720&q=80',
		imageHeight: 210,
	},
	{
		title: 'After hours',
		category: 'Office',
		image:
			'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=720&q=80',
		imageHeight: 280,
	},
] as const

export function createItems(start: number, count: number): GalleryItem[] {
	return Array.from({ length: count }, (_, offset) => {
		const index = start + offset
		const source = gallerySource[index % gallerySource.length]

		return {
			...source,
			id: `gallery-${index}`,
			title: `${source.title} ${Math.floor(index / gallerySource.length) + 1}`,
		}
	})
}
