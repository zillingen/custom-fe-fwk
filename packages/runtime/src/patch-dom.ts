import { removeAttribute, removeStyle, setAttribute, setStyle } from './attributes';
import { destroyDom } from './destroy-dom';
import { DOM_TYPES, extractChildren } from './h';
import type { EventHandlers, VComponentNode, VElementNode, VNode, VNodeProps, VTextNode } from './h.types'
import type { ComponentInstance } from './component';
import { mountDom } from './mount-dom';
import { areNodesEqual } from './nodes-equal';
import { ARRAY_DIFF_OP, arraysDiff, arraysDiffSequence } from './utils/arrays';
import { objectsDiff } from './utils/objects';
import { isNotBlankOrEmptyString } from './utils/strings';
import { addEventListener } from './events'
import { extractPropsAndEvents } from './utils/props';

export const patchDOM = (
  oldVdom: VNode, 
  newVdom: VNode, 
  parentEl: HTMLElement,
  hostComponent: ComponentInstance | null = null
): VNode => {
  if (!areNodesEqual(oldVdom, newVdom)) {
    const index = findIndexInParent(parentEl, oldVdom.el)
    destroyDom(oldVdom)
    mountDom(
      newVdom, 
      parentEl, 
      index,
      hostComponent
    )

    return newVdom
  }

  if (!oldVdom.el) {
    throw new Error('Old VNode has no DOM element attached')
  }

  newVdom.el = oldVdom.el

  switch (newVdom.type) {
    case DOM_TYPES.TEXT: {
      patchText(oldVdom as VTextNode, newVdom as VTextNode)

      return newVdom
    }

    case DOM_TYPES.ELEMENT: {
      patchElement(
        oldVdom as VElementNode, 
        newVdom as VElementNode,
        hostComponent
      )
      break
    }

    case DOM_TYPES.COMPONENT: {
      patchComponent(
        oldVdom as VComponentNode, 
        newVdom as VComponentNode
      )
      break
    }
  }

  patchChildren(oldVdom, newVdom, hostComponent)

  return newVdom
}

const findIndexInParent = (parentEl: HTMLElement, el?: HTMLElement | Text) => {
  if (!el) {
    return null
  }

  const index = Array.from(parentEl.childNodes).indexOf(el)

  if (index < 0) {
    return null
  }

  return index
}

const patchText = (oldVdom: VTextNode, newVdom: VTextNode) => {
  const el = oldVdom.el
  const { value: oldText } = oldVdom
  const { value: newText } = newVdom

  if (oldText !== newText) {
    el!.nodeValue = newText
  }
}

const patchElement = (
  oldVdom: VElementNode, 
  newVdom: VElementNode,
  hostComponent: ComponentInstance | null
) => {
  const el = oldVdom.el

  if (!el) {
    throw new Error('Element VNode has no DOM element attached')
  }

  const {
    class: oldClass,
    style: oldStyle,
    on: oldEvents,
    ...oldAttrs
  } = oldVdom.props ?? {}
  const {
    class: newClass,
    style: newStyle,
    on: newEvents,
    ...newAttrs
  } = newVdom.props ?? {}
  const { listeners: oldListeners } = oldVdom

  patchAttrs(el, oldAttrs, newAttrs)
  patchClasses(el, oldClass, newClass)
  patchStyles(el, oldStyle, newStyle)
  newVdom.listeners = patchEvents(
    el, 
    oldListeners ?? {}, 
    oldEvents ?? {}, 
    newEvents ?? {},
    hostComponent
  )
}

const patchAttrs = (el: HTMLElement, oldAttrs: Record<string, unknown>, newAttrs: Record<string, unknown>) => {
  const { added, removed, updated } = objectsDiff(oldAttrs, newAttrs)

  for (const attr of removed) {
    removeAttribute(el, attr)
  }

  for (const attr of added.concat(updated)) {
    setAttribute(el, attr, newAttrs[attr] ?? null)
  }
}

const patchClasses = (el: HTMLElement, oldClass: VNodeProps['class'], newClass: VNodeProps['class']) => {
  const oldClasses = toClassList(oldClass)
  const newClasses = toClassList(newClass)

  const { added, removed } = arraysDiff(oldClasses, newClasses)

  if (removed.length > 0) {
    el.classList.remove(...removed)
  }

  if (added.length > 0) {
    el.classList.add(...added)
  }
}

const toClassList = (classes: VNodeProps['class'] = '') => {
  return Array.isArray(classes)
    ? classes.filter(isNotBlankOrEmptyString)
    : classes.split(/(\s+)/).filter(isNotBlankOrEmptyString)
}

const patchStyles = (el: HTMLElement, oldStyle: VNodeProps['style'] = {}, newStyle: VNodeProps['style'] = {}) => {
  const { added, removed, updated } = objectsDiff(oldStyle, newStyle)

  for (const style of removed) {
    removeStyle(el, style)
  }

  for (const style of added.concat(updated)) {
    setStyle(el, style, newStyle[style] ?? null)
  }
}

const patchEvents = (
  el: HTMLElement, 
  oldListeners: EventHandlers = {},
  oldEvents: EventHandlers = {},
  newEvents: EventHandlers = {},
  hostComponent: ComponentInstance | null
) => {
  const { removed, added, updated } = objectsDiff(oldEvents, newEvents)

  for (const name of removed.concat(updated)) {
    const eventName = name as keyof EventHandlers
    if (oldListeners[eventName]) {
      el.removeEventListener(eventName, oldListeners[eventName])
    }
  }

  const addedListeners: EventHandlers = {}

  for (const name of added.concat(updated)) {
    const eventName = name as keyof EventHandlers
    if (newEvents[eventName]) {
      const listener =
        addEventListener(
          eventName, 
          newEvents[eventName], 
          el,
          hostComponent
        )
      addedListeners[eventName] = listener
    }
  }

  return addedListeners
}

const patchChildren = (
  oldVdom: VNode, 
  newVdom: VNode,
  hostComponent: ComponentInstance | null
) => {
  const oldChildren = extractChildren(oldVdom)
  const newChildren = extractChildren(newVdom)
  const parentEl = oldVdom.el as HTMLElement

  const diffSeq = arraysDiffSequence(
    oldChildren,
    newChildren,
    areNodesEqual
  )

  for (const operation of diffSeq) {
    const { index, item } = operation
    const offset = hostComponent?.offset ?? 0

    switch (operation.op) {
      case ARRAY_DIFF_OP.ADD: {
        mountDom(
          item, 
          parentEl, 
          index + offset, 
          hostComponent
        )
        break
      }

      case ARRAY_DIFF_OP.REMOVE: {
        destroyDom(item)
        break
      }

      case ARRAY_DIFF_OP.MOVE: {
        const { originalIndex } = operation
        const oldChild = oldChildren[originalIndex]!
        const newChild = newChildren[index]!
        const el = oldChild.el
        const elAtTargetIndex = parentEl.childNodes[index + offset]

        parentEl.insertBefore(el!, elAtTargetIndex ?? null)
        patchDOM(
          oldChild, 
          newChild, 
          parentEl, 
          hostComponent
        )

        break
      }

      case ARRAY_DIFF_OP.NOOP: {
        const { originalIndex } = operation
        patchDOM(
          oldChildren[originalIndex]!, 
          newChildren[index]!, 
          parentEl,
          hostComponent
        )
        break
      }
    }
  }
}

const patchComponent = (oldVdom: VComponentNode, newVdom: VComponentNode) => {
  const { component } = oldVdom
  const { props } = extractPropsAndEvents(newVdom)

  if (!component) {
    throw new Error('The component property is undefined')
  }

  component.updateProps(props)
  newVdom.component = component
  newVdom.el = component.firstElement!
}
