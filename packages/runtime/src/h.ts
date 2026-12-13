import { withoutNulls } from './utils/arrays'
import type { VNode, VNodeProps, VElementNode, VFragmentNode, VTextNode, VComponentNode } from './h.types';
import type { ComponentClass } from './component';

export const DOM_TYPES = {
  TEXT: 'text',
  ELEMENT: 'element',
  FRAGMENT: 'fragment',
  COMPONENT: 'component',
} as const;

export function h(
  tag: keyof HTMLElementTagNameMap,
  props?: VNodeProps,
  children?: Array<VNode | string | null | undefined>
): VElementNode

export function h(
  tag: ComponentClass,
  props?: VNodeProps,
  children?: Array<VNode | string | null | undefined>
): VComponentNode

export function h(
  tag: keyof HTMLElementTagNameMap | ComponentClass,
  props: VNodeProps = {},
  children: Array<VNode | string | null | undefined> = []
): VElementNode | VComponentNode {
  if (typeof tag === 'string') {
    return {
      tag,
      props,
      type: DOM_TYPES.ELEMENT,
      children: mapTextNodes(withoutNulls(children)),
    }
  }
  
  return {
    tag,
    props,
    type: DOM_TYPES.COMPONENT
  }
};

const mapTextNodes = (children: Array<VNode | string>): VNode[] =>
  children.map((child) => typeof child === 'string' ? hString(child) : child) 

export const hString = (value: string): VTextNode => ({ type: DOM_TYPES.TEXT, value })

export const hFragment = (vNodes: Array<VNode | string | null | undefined>): VFragmentNode => ({
  type: DOM_TYPES.FRAGMENT,
  children: mapTextNodes(withoutNulls(vNodes))
})

export const extractChildren = (vdom: VNode): VNode[] => {
  if (vdom.type === DOM_TYPES.TEXT || !vdom.children) {
    return []
  }

  const children: VNode[] = []

  for (const child of vdom.children) {
    if (child.type === DOM_TYPES.FRAGMENT) {
      children.push(...extractChildren(child))
    } else {
      children.push(child)
    }
  }

  return children
}