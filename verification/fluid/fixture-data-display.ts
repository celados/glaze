// Scenarios of the display primitives (progress,
// avatar, hover card, tree view), shared by the Storybook stories and, for the
// avatar, verbatim with the FF reference fixture (copied as data-display.ts).
// FF has no avatar component; it draws avatars inline in its sidebar
// (registry/blocks/sidebar-user-footer.tsx, the app-sidebar block), which the
// reference case renders with this data. Framework-free.

/** A deterministic portrait: a two-tone circle-and-shoulders silhouette. */
export const avatarImage =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23c7d2fe'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%236366f1'/%3E%3Crect x='8' y='26' width='24' height='18' rx='12' fill='%236366f1'/%3E%3C/svg%3E"

/** Sidebar user rows: an image avatar and an initials avatar. */
export const avatarRows = [
	{ name: 'Jane Doe', initials: 'J', image: true },
	{ name: 'Mika Ito', initials: 'M', image: false },
] as const

/** Progress values the stories show, in percent. */
export const progressValues = [0, 40, 100] as const

/** Tree view: a small project. */
export const treeFiles = {
	label: 'Project files',
	expanded: ['app', 'components'],
	selected: 'tree-view',
} as const
