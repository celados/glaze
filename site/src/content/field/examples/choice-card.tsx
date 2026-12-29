import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'
import { omit } from 'solid-js'

// The card is the only <label>: its inner parts render as <span>s.
const asSpan = (props: Record<string, unknown>) => <span {...props} />
const asTitle = (props: Record<string, unknown>) => {
	const rest = omit(props, 'for')
	return <span {...rest} />
}

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldChoiceCard() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldGroup>
				<FieldLabel>
					<Field name="kubernetes" orientation="horizontal" render={asSpan}>
						<Checkbox defaultChecked />
						<FieldLabel render={asTitle}>Kubernetes</FieldLabel>
						<FieldDescription render={asSpan}>
							Run GPU workloads on a K8s cluster.
						</FieldDescription>
					</Field>
				</FieldLabel>
				<FieldLabel>
					<Field name="vm" orientation="horizontal" render={asSpan}>
						<Checkbox />
						<FieldLabel render={asTitle}>Virtual machine</FieldLabel>
						<FieldDescription render={asSpan}>
							Access a cluster to run GPU workloads.
						</FieldDescription>
					</Field>
				</FieldLabel>
			</FieldGroup>
		</div>
	)
}
