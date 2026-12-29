// Content of the FF ThinkingSteps docs page (upstream
// app/docs/thinking-steps/page.tsx), shared by the Glaze stories
// (stories/fluid/thinking-steps.stories.tsx, thinking-steps-docs.tsx) and the
// reference cases (reference/docs/thinking-steps.tsx). Framework-free. The page
// has no playground and no configurable demo, so its stories take no args.

/**
 * Section frames: the preview column. The Streaming Text demo is `w-full px-8`,
 * so the stage shrink-wraps it to a fixed width on both sides.
 */
export const thinkingStepsDocsFrames = { streamingText: 480 } as const

/** The "Basic" step details. */
export const thinkingStepsBasicDetails = [
	'Read accordion.tsx',
	'Read icon-context.tsx',
	'Read badge.tsx',
	'Read use-fluid-hover.ts',
	'Read components.ts',
	'Read postbuild-registry.mjs',
] as const

/** The "Full Example" step details. */
export const thinkingStepsFullDetails = [
	'Read about.html',
	'Read projects.html',
	'Read resume.pdf',
	'Read contact.html',
] as const

/** `STREAMING_TEXT_DESCRIPTIONS`: the long descriptions that stream in. */
export const thinkingStepsStreamingDescriptions = [
	'Establishing a connection to the data warehouse and streaming 2.4 million rows across 47 columns into a memory-mapped buffer. The source table spans three partitions dated from January through March, each containing roughly 800K records with nested JSON fields that need to be flattened before downstream processing can begin.',
	'Running a full schema validation pass against the canonical type definitions. Checking that all 47 columns match their expected types, verifying nullability constraints on the 12 required fields, confirming foreign key references resolve correctly against the dimension tables, and flagging any new columns that appeared since the last successful run on March 15th.',
	'Applying the full normalization pipeline: flattening nested address objects into discrete columns, deduplicating records that share the same composite key across partitions, converting all timestamps from mixed UTC and local offsets into a canonical ISO 8601 format, and running the currency conversion step for the 14 non-USD transaction currencies using the daily exchange rate snapshot.',
	"Executing 23 data quality assertions: verifying that output row counts fall within the expected 2% tolerance of the source, checking that the revenue distribution skew hasn't shifted beyond 1.5 standard deviations from the trailing 30-day average, confirming referential integrity against all five dimension tables, and ensuring that no single partition exceeds 40% of total volume which would indicate an upstream ingestion anomaly.",
	'Compressing the validated dataset into 847 Snappy-encoded Parquet files partitioned by region and date, uploading each file to the staging bucket with server-side encryption enabled, registering the new partition metadata in the Hive metastore, and triggering the downstream Airflow DAG that handles incremental merges into the production fact table.',
]

export const thinkingStepsStreamingLabels = [
	'Loading dataset',
	'Validating schema',
	'Transforming records',
	'Running quality checks',
	'Writing output',
] as const

/**
 * `/og.png` of the page's image demos, which the reference serves from its own
 * public folder; both sides draw this data URI instead (1200x600, the file's
 * ratio), so the picture does not depend on a root-relative asset.
 */
export const thinkingStepsDocsImage =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='600' viewBox='0 0 1200 600'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23e0e7ff'/%3E%3Cstop offset='1' stop-color='%23fde68a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='600' fill='url(%23a)'/%3E%3Crect x='96' y='96' width='520' height='72' rx='16' fill='%23171717' fill-opacity='.82'/%3E%3Crect x='96' y='208' width='760' height='28' rx='14' fill='%23171717' fill-opacity='.35'/%3E%3Crect x='96' y='260' width='640' height='28' rx='14' fill='%23171717' fill-opacity='.25'/%3E%3Crect x='96' y='400' width='200' height='64' rx='32' fill='%23171717'/%3E%3C/svg%3E"
