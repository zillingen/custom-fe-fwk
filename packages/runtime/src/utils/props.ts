import type { EventHandlers, VComponentNode, VElementNode, VNodeProps } from '../h.types';

// TODO: add tests
export const extractPropsAndEvents = (
  vdom: VElementNode | VComponentNode
): { events: EventHandlers, props: Omit<VNodeProps, 'on'> } => {
  const { on: events = {}, ...props } = vdom.props ?? {}

  return { events, props }
}
