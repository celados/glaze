import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@celados/glaze/table'
import { For } from 'solid-js'

const people = [
	['Alice', 'Engineer', 'Active'],
	['Bob', 'Designer', 'Away'],
	['Carol', 'Manager', 'Active'],
]

export default function TableBasic() {
	return (
		<div style={{ width: '100%' }}>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						<TableHead>Role</TableHead>
						<TableHead>Status</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For each={people}>
						{(row, index) => (
							<TableRow index={index()}>
								<For each={row}>{(cell) => <TableCell>{cell}</TableCell>}</For>
							</TableRow>
						)}
					</For>
				</TableBody>
			</Table>
		</div>
	)
}
