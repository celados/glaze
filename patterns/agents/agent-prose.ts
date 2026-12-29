import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'

import { agentProseStyles as s } from './agent-prose-styles'
import { attachAgentProse, type ProseClasses } from './agent-prose.motion'
export function prose(kind: 'bubble' | 'response') {
	const response = kind === 'response',
		classFor = (...styles: stylex.StyleXStyles[]) =>
			stylex.attrs(...styles).class ?? ''
	const classes: ProseClasses = {
		link: classFor(s.link),
		code: classFor(s.code, response ? s.responseCode : s.bubbleCode),
		unordered: classFor(s.unordered, response ? s.responseList : s.bubbleList),
		ordered: classFor(s.ordered, response ? s.responseList : s.bubbleList),
		listRow: response ? classFor(s.responseListRow) : '',
		paragraph: classFor(response ? s.responseParagraph : s.bubbleParagraph),
		pre: classFor(s.pre, response ? s.responsePre : s.bubblePre),
		preCode: response
			? classFor(s.code, s.responseCode, s.responsePreCode)
			: '',
	}
	return motion<HTMLElement>((element) => attachAgentProse(element, classes))
}
