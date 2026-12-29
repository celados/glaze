import { createSignal } from 'solid-js'

import {
	Table,
	TableBody,
	TableEmpty,
	TableHead,
	TableHeader,
	TableRow,
} from '../../../../src/components/table'

// Every server node of the empty state, its JSX slots included.
export const claim =
	'[data-testid="members-empty"], [data-testid="members-empty"] *'

export function Fixture() {
	const [invites, setInvites] = createSignal(0)
	return (
		<>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						<TableHead>Role</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<TableEmpty
						data-testid="members-empty"
						columns={2}
						title={<strong>No members yet</strong>}
						description={<em>People you invite show up here.</em>}
						action={
							<button type="button" onClick={() => setInvites((n) => n + 1)}>
								Invite member
							</button>
						}
					/>
				</TableBody>
			</Table>
			<p data-testid="table-invites">{invites()}</p>
		</>
	)
}
