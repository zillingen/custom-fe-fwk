import equal from 'fast-deep-equal'
import { destroyDom } from './destroy-dom'
import { DOM_TYPES, extractChildren } from './h'
import type { EventHandler, EventHandlers, VNode, VNodeProps } from './h.types'
import { mountDom } from './mount-dom'
import { patchDOM } from './patch-dom'
import { entries, hasOwnProperty } from './utils/objects'
import { Dispatcher } from './dispatcher'
import { withoutNulls } from './utils/arrays'

type ComponentProps = Omit<VNodeProps, 'on'>

type DefineComponentArgs = {
  render: () => VNode
  state: (props: ComponentProps) => Record<string, unknown>
  [key: string]: (() => unknown) | ((props: ComponentProps) => Record<string, unknown>) | (() => VNode)
}

type ComponentState = ReturnType<DefineComponentArgs['state']>

export type ComponentClass = new (
  props?: ComponentProps, 
  events?: EventHandlers, 
  parentComponent?: ComponentInstance | null
) => ComponentInstance
export interface ComponentInstance {
  readonly state: ComponentState
  readonly hostEl: HTMLElement | null
  readonly elements: (HTMLElement | Text | undefined)[]
  readonly firstElement: HTMLElement | undefined
  readonly offset: number
  render(): VNode
  mount(hostEl: HTMLElement, index?: number | null): void
  unmount(): void
  updateState(state: ComponentState): void
  updateProps(props: ComponentProps): void
}

export function defineComponent({ render, state, ...methods }: DefineComponentArgs): new (props?: ComponentProps) => ComponentInstance {
  class Component implements ComponentInstance {
    props: ComponentProps
    state: ComponentState
    #isMounted: boolean = false
    #vdom: VNode | null = null
    #hostEl: HTMLElement | null = null
    #eventHandlers: EventHandlers = {}
    #parentComponent: ComponentInstance | null = null
    #dispatcher = new Dispatcher()
    #subscriptions: (() => void)[] = []

    constructor(
      props: ComponentProps = {},
      eventHandlers: EventHandlers = {},
      parentComponent: ComponentInstance | null | undefined = null
    ) {
      this.props = props
      this.state = state ? state(props) : {}
      this.#eventHandlers = eventHandlers
      this.#parentComponent = parentComponent
    }

    get hostEl(): HTMLElement | null {
      return this.#hostEl
    }

    get elements() {
      if (this.#vdom == null) {
        return []
      }

      if (this.#vdom.type === DOM_TYPES.FRAGMENT) {
        return extractChildren(this.#vdom).flatMap((child) => {
          if (child.type === DOM_TYPES.COMPONENT) {
            if (!child.component) {
              throw new Error('Child component not instatiated')
            }

            return child.component.elements
          }

          return [child.el]
        })
      }

      return [this.#vdom.el]
    }

    get firstElement() {
      return this.elements[0] as HTMLElement | undefined
    }

    get offset() {
      if (this.#vdom?.type === DOM_TYPES.FRAGMENT) {
        if (!this.#hostEl || !this.firstElement) return 0
        return Array.from(this.#hostEl.children).indexOf(this.firstElement)
      }

      return 0
    }

    emit(eventName: string, payload: unknown) {
      this.#dispatcher.dispatch(eventName, payload)
    }

    updateProps(props: ComponentProps) {
      const newProps = { ...this.props, ...props }

      if (equal(this.props, newProps)) {
        return 
      }

      this.props = newProps
      this.#patch()
    }

    updateState(state: ComponentState) {
      this.state = { ...this.state, ...state }
      this.#patch()
    }

    render(): VNode {
      return render.call(this)
    }

    mount(hostEl: HTMLElement, index: number | null = null) {
      if (this.#isMounted) {
        throw new Error('Component is already mounted')
      }

      this.#vdom = this.render()
      mountDom(this.#vdom, hostEl, index, this)
      this.#wireEventHandlers()

      this.#hostEl = hostEl
      this.#isMounted = true
    }

    unmount() {
      if (!this.#isMounted) {
        throw new Error('Component is not mounted')
      }

      destroyDom(this.#vdom!)
      this.#subscriptions.forEach((unsubscribe) => unsubscribe())

      this.#vdom = null
      this.#isMounted = false
      this.#hostEl = null
      this.#subscriptions = []
    }

    #patch() {
      if (!this.#isMounted) {
        throw new Error('Component is not mounted')
      }

      const vdom = this.render()

      if (!this.#vdom || !this.#hostEl) {
        throw new Error('Component is not mounted')
      }

      this.#vdom = patchDOM(this.#vdom, vdom, this.#hostEl, this)
    }

    #wireEventHandlers() {
      this.#subscriptions = withoutNulls(
        entries(this.#eventHandlers).map(
          ([eventName, handler]) => 
            typeof handler === 'function'
              ? this.#wireEventHandler(eventName, handler)
              : null
        )
      )
    }

    #wireEventHandler(eventName: string, handler: EventHandler) {
      return this.#dispatcher.subscribe(eventName, (paylaod) => {
        if (this.#parentComponent) {
          handler.call(this.#parentComponent, paylaod)
        } else {
          handler(paylaod)
        }
      })
    }
  }

  for (const methodName in methods) {
    if (hasOwnProperty(Component, methodName)) {
      throw new Error(`Method "${methodName}()" already exists in the component`)
    }    

    (Component.prototype as unknown as Record<string, unknown>)[methodName] = methods[methodName]
  }

  return Component
}
