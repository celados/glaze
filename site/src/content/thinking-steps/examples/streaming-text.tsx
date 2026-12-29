import {
	ThinkingStep,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
	type StepStatus,
} from '@celados/glaze/thinking-steps'
import { createSignal, For, onSettled } from 'solid-js'

const steps = [
	{
		label: 'Loading dataset',
		text: 'Establishing a connection to the data warehouse and streaming 2.4 million rows across 47 columns into a memory-mapped buffer. The source table spans three partitions dated from January through March, each containing roughly 800K records with nested JSON fields that need to be flattened before downstream processing can begin.',
	},
	{
		label: 'Validating schema',
		text: 'Running a full schema validation pass against the canonical type definitions. Checking that all 47 columns match their expected types, verifying nullability constraints on the 12 required fields, confirming foreign key references resolve correctly against the dimension tables, and flagging any new columns that appeared since the last successful run on March 15th.',
	},
	{
		label: 'Transforming records',
		text: 'Applying the full normalization pipeline: flattening nested address objects into discrete columns, deduplicating records that share the same composite key across partitions, converting all timestamps from mixed UTC and local offsets into a canonical ISO 8601 format, and running the currency conversion step for the 14 non-USD transaction currencies using the daily exchange rate snapshot.',
	},
	{
		label: 'Running quality checks',
		text: "Executing 23 data quality assertions: verifying that output row counts fall within the expected 2% tolerance of the source, checking that the revenue distribution skew hasn't shifted beyond 1.5 standard deviations from the trailing 30-day average, confirming referential integrity against all five dimension tables, and ensuring that no single partition exceeds 40% of total volume which would indicate an upstream ingestion anomaly.",
	},
	{
		label: 'Writing output',
		text: 'Compressing the validated dataset into 847 Snappy-encoded Parquet files partitioned by region and date, uploading each file to the staging bucket with server-side encryption enabled, registering the new partition metadata in the Hive metastore, and triggering the downstream Airflow DAG that handles incremental merges into the production fact table.',
	},
]

/** Characters streamed per 16ms tick, like an LLM writing. */
const perTick = 3

export default function ThinkingStepsStreamingText() {
	// The step being written (steps.length: the pipeline is complete) and how
	// much of its text has arrived.
	const [step, setStep] = createSignal(0)
	const [chars, setChars] = createSignal(0)
	onSettled(() => {
		let current = 0
		let count = 0
		const timer = setInterval(() => {
			if (count >= steps[current]!.text.length) {
				current += 1
				count = 0
			} else {
				count += perTick
			}
			setStep(current)
			setChars(count)
			if (current >= steps.length) clearInterval(timer)
		}, 16)
		return () => clearInterval(timer)
	})
	const status = (index: number): StepStatus =>
		index < step() ? 'complete' : index === step() ? 'active' : 'pending'
	return (
		<ThinkingSteps style={{ width: '100%' }}>
			<ThinkingStepsHeader />
			<ThinkingStepsContent>
				<For each={steps}>
					{(item, index) => (
						<ThinkingStep
							showIcon={false}
							label={item.label}
							status={status(index())}
							description={
								status(index()) === 'active'
									? item.text.slice(0, chars())
									: item.text
							}
							isLast={step() <= index()}
						/>
					)}
				</For>
				<ThinkingStep
					showIcon={false}
					label="Pipeline complete"
					status={step() >= steps.length ? 'complete' : 'pending'}
					isLast
				/>
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
