import type { EventHandlers, EventHandler, EventName } from './h.types'
import type { ComponentInstance } from './component'
import { entries } from './utils/objects'

export const addEventListeners = (
  listeners: EventHandlers = {}, 
  el: Element | null,
  hostComponent: ComponentInstance | null = null
): EventHandlers => {
  const addedListeners: EventHandlers = {}

  if (!el) return addedListeners

  entries(listeners).forEach(([eventName, handler]) => {
    if (handler) {
      const listener = addEventListener(
        eventName, 
        handler, 
        el,
        hostComponent
      )
      addedListeners[eventName] = listener
    }
  })

  return addedListeners
}

export const addEventListener = (
  eventName: EventName, 
  handler: EventHandler, 
  el: Element,
  hostComponent: ComponentInstance | null = null
): EventHandler => {
  function boundHandler(this: unknown, ...args: unknown[]) {
    if (hostComponent) {
      (handler as (...args: unknown[]) => void).apply(hostComponent, args)
    } else {
      handler.call(this as HTMLElement, ...args)
    }
  }

  el.addEventListener(eventName, boundHandler)

  return boundHandler
}

export const removeEventListeners = (listeners: EventHandlers = {}, el: HTMLElement | null): void => {
  if (!el) return
  
  entries(listeners).forEach(([eventName, listener]) => {
    if (listener) {
      el.removeEventListener(eventName, listener)
    }
  })
}