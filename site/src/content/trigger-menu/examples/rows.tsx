import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import { IconFile, IconUser } from '@celados/glaze/icons'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuGroup,
	TriggerMenuGroupLabel,
	TriggerMenuInput,
	TriggerMenuItem,
	TriggerMenuList,
	TriggerMenuSeparator,
	TriggerMenuStatus,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: 360 },
})

export default function TriggerMenuRows() {
	return (
		<div {...stylex.props(s.frame)}>
			<TriggerMenu triggers={[{ char: '@' }]}>
				<Field>
					<FieldLabel>Message</FieldLabel>
					<FieldControl
						render={(control) => (
							<TriggerMenuInput
								{...control}
								placeholder="Type @ to reference…"
							/>
						)}
					/>
				</Field>
				<TriggerMenuStatus />
				<TriggerMenuContent>
					<TriggerMenuList>
						<TriggerMenuGroup>
							<TriggerMenuGroupLabel>People</TriggerMenuGroupLabel>
							<TriggerMenuItem
								value="hollis"
								label="Hollis Grant"
								icon={IconUser}
								description="Design lead"
							/>
							<TriggerMenuItem
								value="ines"
								label="Inès Moreau"
								icon={IconUser}
								description="On leave"
								disabled
							/>
						</TriggerMenuGroup>
						<TriggerMenuSeparator />
						<TriggerMenuGroup>
							<TriggerMenuGroupLabel>Files</TriggerMenuGroupLabel>
							<TriggerMenuItem
								value="routes"
								label="routes.ts"
								icon={IconFile}
								keywords={['router']}
							/>
							<TriggerMenuItem
								value="readme"
								label="README.md"
								icon={IconFile}
							/>
						</TriggerMenuGroup>
					</TriggerMenuList>
				</TriggerMenuContent>
			</TriggerMenu>
		</div>
	)
}
