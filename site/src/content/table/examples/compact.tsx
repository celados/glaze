import { Badge } from '@celados/glaze/badge'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@celados/glaze/table'
import { For } from 'solid-js'

const invoices = [
	{ id: 'INV-1042', customer: 'Acme', status: 'Paid' },
	{ id: 'INV-1043', customer: 'Globex', status: 'Pending' },
	{ id: 'INV-1044', customer: 'Initech', status: 'Paid' },
	{ id: 'INV-1045', customer: 'Umbrella', status: 'Overdue' },
] as const

const color = {
	Paid: 'success',
	Pending: 'warning',
	Overdue: 'danger',
} as const

export default function TableCompact() {
	return (
		<div style={{ width: '100%' }}>
			<Table size="compact">
				<TableHeader>
					<TableRow>
						<TableHead>Invoice</TableHead>
						<TableHead>Customer</TableHead>
						<TableHead>Status</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For each={invoices}>
						{(invoice, index) => (
							<TableRow index={index()}>
								<TableCell>{invoice.id}</TableCell>
								<TableCell>{invoice.customer}</TableCell>
								<TableCell>
									<Badge variant="ghost" color={color[invoice.status]}>
										{invoice.status}
									</Badge>
								</TableCell>
							</TableRow>
						)}
					</For>
				</TableBody>
			</Table>
		</div>
	)
}
