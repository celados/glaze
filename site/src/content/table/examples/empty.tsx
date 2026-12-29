import { button } from '@celados/glaze/stylex/button'
import {
	Table,
	TableBody,
	TableEmpty,
	TableHead,
	TableHeader,
	TableRow,
} from '@celados/glaze/table'

export default function TableEmptyExample() {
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
					<TableEmpty
						columns={3}
						title="No members yet"
						description="People you invite show up here."
						action={
							<button
								type="button"
								{...button({ variant: 'secondary', size: 'compact' })}
							>
								Invite people
							</button>
						}
					/>
				</TableBody>
			</Table>
		</div>
	)
}
