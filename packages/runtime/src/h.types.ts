import type { ComponentClass, ComponentInstance } from './component'
import { DOM_TYPES } from './h'

export type DOM_TYPES_TYPE = typeof DOM_TYPES[keyof typeof DOM_TYPES]

export type VNode = VElementNode | VTextNode | VFragmentNode | VComponentNode

export type EventName = keyof GlobalEventHandlersEventMap | (string & {})

export type EventHandlers = Partial<{
  [K in EventName]: EventHandler | null | undefined
}>

export type VNodeProps = {
  on?: EventHandlers,
  class?: string | string[]
  style?: Record<string, string | null>
  [prop: string]: unknown
}

export type EventHandler = (this: ThisParameterType<HTMLElement>, payload?: unknown) => void | undefined

export type VElementNode = {
  type: 'element'
  tag: keyof HTMLElementTagNameMap
  props?: VNodeProps
  children?: VNode[]
  el?: HTMLElement
  listeners?: EventHandlers
}

export type VComponentNode = {
  type: 'component'
  tag: ComponentClass
  props?: VNodeProps
  children?: VNode[] // TODO: implement later (component slots)
  component?: ComponentInstance
  el?: HTMLElement
}

export type VTextNode = {
  value: string
  type: 'text'
  el?: Text
}

export type VFragmentNode = {
  type: 'fragment'
  children: VNode[]
  el?: HTMLElement
}
