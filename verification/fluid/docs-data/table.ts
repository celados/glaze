// Copy of the FF Table docs page's "Basic" example (upstream
// app/docs/table/page.tsx). The page wraps the table in `w-full`; the stage
// shrink-wraps, so both sides use this fixed frame. Shared by
// stories/fluid/table.stories.tsx and reference/docs/table.tsx.
export const tableDocsFrame = { width: 480 } as const
export const tableDocsColumns = ['Name', 'Role', 'Status'] as const
export const tableDocsRows = [
	['Alice', 'Engineer', 'Active'],
	['Bob', 'Designer', 'Away'],
	['Carol', 'Manager', 'Active'],
] as const
