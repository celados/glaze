// FF Switch docs page, the "Basic" and "Disabled" sections (upstream app/docs/switch/page.tsx).
// Shared by the Glaze story (stories/fluid/switch.stories.tsx) and the reference
// case (reference/docs/switch.tsx). Framework-free.

export const switchDocs = { label: 'Notifications', checked: false } as const

/** "Disabled": `checked={false}`, `disabled`. */
export const switchDocsDisabled = {
	label: 'Disabled option',
	checked: false,
} as const
