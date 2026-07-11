import { destroyDom } from './destroy-dom'
import { Dispatcher } from './dispatcher'
import type { VNode } from './h.types'
import { mountDom } from './mount-dom'
import { patchDOM } from './patch-dom'

export type State = Record<string, unknown>
export type Reducer<S = State> = (state: S, payload: unknown) => S

export interface App<S = State> {
  state: S
  view: (state: S, emit: EmitFunction) => VNode
  reducers?: Record<string, (state: S, payload: unknown) => S>
}

export interface AppInstance {
  mount(parentEl: HTMLElement): void
  unmount(): void
}

export type EmitFunction = (eventName: string, payload?: unknown) => void

export function createApp<S>({ state, view, reducers = {} }: App<S>): AppInstance {
  let parentEl: HTMLElement | null = null
  let vdom: VNode | null = null

  const dispatcher = new Dispatcher()
  const subscriptions = [dispatcher.afterEveryCommand(renderApp)]

  function emit(eventName: string, payload?: unknown) {
    dispatcher.dispatch(eventName, payload)
  }

  for (const actionName in reducers) {
    const reducer = reducers[actionName]

    if (!reducer) continue

    const subs = dispatcher.subscribe(actionName, (payload) => {
      state = reducer(state, payload)
    })
    subscriptions.push(subs)
  }

  function renderApp() {
    if (!parentEl || !(parentEl instanceof HTMLElement)) {
      throw new Error('Invalid parent element provided to renderApp()')
    }

    if (!vdom) {
      throw new Error('Cannot patch DOM: no previous VDOM')
    }

    const newVdom = view(state, emit)
    vdom = patchDOM(vdom, newVdom, parentEl)
  }

  return {
    mount(_parentEl: HTMLElement) {
      if (!_parentEl || !(_parentEl instanceof HTMLElement)) {
        throw new Error('Invalid parent element provided to renderApp()')
      }
      if (parentEl) {
       throw new Error('App is already mounted')
      }
      parentEl = _parentEl
      vdom = view(state, emit)
      mountDom(vdom, parentEl)
    },

    unmount() {
      if (vdom) {
        destroyDom(vdom)
        vdom = null
      }

      subscriptions.forEach((unsubscribe) => unsubscribe())
      subscriptions.length = 0
    }
  }
}