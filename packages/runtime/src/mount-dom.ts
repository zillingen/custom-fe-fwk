import { setAttributes } from './attributes';
import { addEventListeners } from './events';
import { DOM_TYPES } from './h';
import type { VNodeProps, VElementNode, VFragmentNode, VNode, VTextNode, VComponentNode } from './h.types'
import type { ComponentInstance } from './component';
import { extractPropsAndEvents } from './utils/props';

export const mountDom = (
  vdom: VNode, 
  parentEl: HTMLElement, 
  index?: number | null,
  hostComponent: ComponentInstance | null = null
): void => {
  switch (vdom.type) {
    case DOM_TYPES.TEXT:
      createTextNode(vdom, parentEl, index) 
      break
    case DOM_TYPES.ELEMENT:
      createElementNode(vdom, parentEl, index, hostComponent)
      break
    case DOM_TYPES.FRAGMENT:
      createFragmentNodes(vdom, parentEl, index, hostComponent)
      break
    case DOM_TYPES.COMPONENT:
      createComponentNode(vdom, parentEl, index, hostComponent)
      break
    default:
      throw new Error(`Can't mount DOM from: ${vdom}`)
  }
}

const createTextNode = (node: VTextNode, parentEl: HTMLElement, index?: number | null) => {
  const { value } = node

  const textNode = document.createTextNode(value)
  node.el = textNode

  insert(textNode, parentEl, index)
}

const createFragmentNodes = (
  vdom: VFragmentNode, 
  parentEl: HTMLElement, 
  index?: number | null,
  hostComponent: ComponentInstance | null = null
) => {
  const { children } = vdom
  vdom.el = parentEl

  children.forEach((child, i) => 
    mountDom(
      child, 
      parentEl, 
      index ? index + i : null,
      hostComponent
    )
  )
}

const createElementNode = (
  vdom: VElementNode, 
  parentEl: HTMLElement, 
  index?: number | null,
  hostComponent: ComponentInstance | null = null
) => {
  const { tag, props, children } = vdom

  const element = document.createElement(tag)
  if (!element) {
    throw new Error(`Can't create element for ${tag}`)
  }
  addProps(element, props, vdom, hostComponent)
  vdom.el = element

  children?.forEach((child) => mountDom(child, element, null, hostComponent))
  insert(element, parentEl, index)
}

const createComponentNode = (
  vdom: VComponentNode, 
  parentEl: HTMLElement, 
  index?: number | null,
  hostComponent: ComponentInstance | null = null
) => {
  // TODO: implement component slots. `vdom.children` is slot content: pass it to the
  // component and let its `render()` place it (e.g. `hFragment(this.children)`).
  // Do not mount it here like `createElementNode` does: children belong to the
  // component's rendered output, not to `parentEl`.
  const Component = vdom.tag
  const { props, events } = extractPropsAndEvents(vdom)
  const component = new Component(props, events, hostComponent)

  component.mount(parentEl, index)
  vdom.component = component
  vdom.el = component.firstElement!
}

const addProps = (
  el: HTMLElement, 
  props: VNodeProps = {}, 
  vdom: VElementNode,
  hostComponent: ComponentInstance | null
) => {
  const { on: events, ...attrs } = props

  vdom.listeners = addEventListeners(events, el, hostComponent) 
  setAttributes(el, attrs)
}

export const insert = (el: HTMLElement | Text, parentEl: HTMLElement, index?: null | number): void => {
  if (index == null) {
    parentEl.append(el)
    return
  }

  if (index < 0) {
    throw new Error(`Index must be a positive integer, got ${index}`)
  }

  const children = parentEl.childNodes

  if (index >= children.length) {
    parentEl.append(el)
  } else {
    const child = children[index]
    if (!child) {
      throw new Error(`Child node with index ${index} does not exist in the parentEl`)
    }
    parentEl.insertBefore(el, child)
  }
}
