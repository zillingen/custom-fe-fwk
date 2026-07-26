import { destroyDom } from './destroy-dom'
import { DOM_TYPES, extractChildren } from './h'
import type { VNode, VNodeProps } from './h.types'
import { mountDom } from './mount-dom'
import { patchDOM } from './patch-dom'
import { hasOwnProperty } from './utils/objects'

export type HostComponent = {
  readonly offset: number
}

type DefineComponentArgs = {
  render: () => VNode
  state: (props: VNodeProps) => Record<string, unknown>
  [key: string]: (() => unknown) | ((props: VNodeProps) => Record<string, unknown>) | (() => VNode)
}

type ComponentState = ReturnType<DefineComponentArgs['state']>

interface ComponentInstance {
  readonly state: ComponentState
  readonly hostEl: HTMLElement | null
  readonly elements: (HTMLElement | Text | undefined)[]
  readonly firstElement: HTMLElement | undefined
  readonly offset: number
  render(): VNode
  mount(hostEl: HTMLElement, index?: number | null): void
  unmount(): void
  updateState(state: ComponentState): void
}

export function defineComponent({ render, state, ...methods }: DefineComponentArgs): new (props?: VNodeProps) => ComponentInstance {
  class Component implements ComponentInstance {
    state: ComponentState
    #isMounted: boolean = false
    #vdom: VNode | null = null
    #hostEl: HTMLElement | null = null

    constructor(props: VNodeProps = {}) {
      this.state = state(props)
    }

    get hostEl(): HTMLElement | null {
      return this.#hostEl
    }

    get elements() {
      if (this.#vdom == null) {
        return []
      }

      if (this.#vdom.type === DOM_TYPES.FRAGMENT) {
        return extractChildren(this.#vdom).map((child) => child.el)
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
      this.#hostEl = hostEl
      this.#isMounted = true
    }

    unmount() {
      destroyDom(this.#vdom!)
      this.#vdom = null
      this.#hostEl = null
      this.#isMounted = false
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
  }

  for (const methodName in methods) {
    if (hasOwnProperty(Component, methodName)) {
      throw new Error(`Method "${methodName}()" already exists in the component`)
    }    

    (Component.prototype as unknown as Record<string, unknown>)[methodName] = methods[methodName]
  }

  return Component
}
