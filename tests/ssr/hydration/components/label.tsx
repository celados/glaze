import { Label } from '../../../../src/components/label'
import { Radio, RadioGroup } from '../../../../src/components/radio'

export const claim = 'label[for="server-plan"]'

export function Fixture() {
	return (
		<section data-testid="labels">
			<Label for="server-plan">Server plan</Label>
			<RadioGroup id="server-plan" defaultValue="pro">
				<Radio value="free" label="Free" index={0} />
				<Radio value="pro" label="Pro" index={1} />
			</RadioGroup>
		</section>
	)
}
