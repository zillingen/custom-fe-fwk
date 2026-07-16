import { describe, it, expect, beforeEach, vi } from 'vitest'
import { defineComponent } from '../component'
import { h, hFragment } from '../h'
import type { VNode } from '../h.types'

const { mountDom, patchDOM, destroyDom } = vi.hoisted(() => ({
  mountDom: vi.fn(),
  patchDOM: vi.fn(),
  destroyDom: vi.fn(),
}))

vi.mock('../mount-dom', () => ({ mountDom }))
vi.mock('../patch-dom', () => ({ patchDOM }))
vi.mock('../destroy-dom', () => ({ destroyDom }))

function simulateMountDom(vdom: VNode, parentEl: HTMLElement) {
  if (vdom.type === 'fragment') {
    vdom.el = parentEl
    vdom.children.forEach((child) => simulateMountDom(child, parentEl))
  } else if (vdom.type === 'element') {
    const el = document.createElement(vdom.tag as string)
    vdom.el = el
    parentEl.append(el)
    vdom.children?.forEach((child) => simulateMountDom(child, el))
  } else if (vdom.type === 'text') {
    const el = document.createTextNode(vdom.value)
    vdom.el = el
    parentEl.append(el)
  }
}

describe('defineComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('basic creation', () => {
    it('returns a constructor', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      expect(Component).toBeTypeOf('function')
    })

    it('creates instance with initial state from props', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: (props) => ({ name: props['name'], count: 0 })
      })

      const instance = new Component({ name: 'Alice' })

      expect(instance.state).toEqual({ name: 'Alice', count: 0 })
    })

    it('has null hostEl and empty elements before mount', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      const instance = new Component()

      expect(instance.hostEl).toBeNull()
      expect(instance.elements).toEqual([])
    })
  })

  describe('render', () => {
    it('delegates to user-defined render function', () => {
      const render = vi.fn(() => h('div'))
      const Component = defineComponent({
        render,
        state: () => ({})
      })

      const instance = new Component()
      mountDom.mockImplementation(simulateMountDom)
      instance.mount(document.createElement('div'))

      expect(render).toHaveBeenCalledOnce()
    })

    it('render has access to component state via this', () => {
      const Component = defineComponent({
        render(this: { state: { title: string } }) {
          return h('h1', {}, [this.state.title])
        },
        state: () => ({ title: 'Hello' })
      })

      const instance = new Component()
      mountDom.mockImplementation(simulateMountDom)
      instance.mount(document.createElement('div'))

      expect(instance.render()).toEqual(h('h1', {}, ['Hello']))
    })
  })

  describe('mount', () => {
    it('calls mountDom with vdom, hostEl, and component', () => {
      const render = vi.fn(() => h('div'))
      const Component = defineComponent({
        render,
        state: () => ({})
      })

      const instance = new Component()
      const hostEl = document.createElement('div')
      instance.mount(hostEl)

      expect(mountDom).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'element', tag: 'div' }),
        hostEl,
        null,
        instance
      )
    })

    it('passes index to mountDom', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      const instance = new Component()
      const hostEl = document.createElement('div')
      instance.mount(hostEl, 3)

      expect(mountDom).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'element' }),
        hostEl,
        3,
        instance
      )
    })

    it('sets hostEl after mount', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      const instance = new Component()
      const hostEl = document.createElement('div')
      instance.mount(hostEl)

      expect(instance.hostEl).toBe(hostEl)
    })

    it('throws when mounted twice', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      const instance = new Component()
      instance.mount(document.createElement('div'))

      expect(() => instance.mount(document.createElement('div')))
        .toThrow('Component is already mounted')
    })
  })

  describe('unmount', () => {
    it('calls destroyDom', () => {
      const vdom = h('div')
      const Component = defineComponent({
        render: () => vdom,
        state: () => ({})
      })

      const instance = new Component()
      instance.mount(document.createElement('div'))
      instance.unmount()

      expect(destroyDom).toHaveBeenCalledWith(vdom)
    })

    it('clears hostEl after unmount', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      const instance = new Component()
      const hostEl = document.createElement('div')
      instance.mount(hostEl)
      instance.unmount()

      expect(instance.hostEl).toBeNull()
    })
  })

  describe('state updates', () => {
    it('merges partial state', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({ name: 'A', count: 1 })
      })

      const instance = new Component()
      mountDom.mockImplementation(simulateMountDom)
      instance.mount(document.createElement('div'))
      instance.updateState({ name: 'B' })

      expect(instance.state).toEqual({ name: 'B', count: 1 })
    })

    it('calls patchDOM on update', () => {
      const vdom = h('div')
      const Component = defineComponent({
        render: () => vdom,
        state: () => ({})
      })

      const instance = new Component()
      mountDom.mockImplementation(simulateMountDom)
      const hostEl = document.createElement('div')
      instance.mount(hostEl)
      instance.updateState({})

      expect(patchDOM).toHaveBeenCalled()
    })

    it('throws when updating unmounted component', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      const instance = new Component()

      expect(() => instance.updateState({}))
        .toThrow('Component is not mounted')
    })
  })

  describe('getters', () => {
    it('elements returns DOM elements after mount', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      mountDom.mockImplementation(simulateMountDom)
      const instance = new Component()
      instance.mount(document.createElement('div'))

      expect(instance.elements).toHaveLength(1)
      expect(instance.firstElement).toBeInstanceOf(HTMLDivElement)
    })

    it('offset returns 0 for non-fragment component', () => {
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({})
      })

      mountDom.mockImplementation(simulateMountDom)
      const instance = new Component()
      instance.mount(document.createElement('div'))

      expect(instance.offset).toBe(0)
    })

    it('elements returns fragment children elements', () => {
      const child1 = h('span')
      const child2 = h('em')
      const Component = defineComponent({
        render: () => hFragment([child1, child2]),
        state: () => ({})
      })

      mountDom.mockImplementation(simulateMountDom)
      const instance = new Component()
      instance.mount(document.createElement('div'))

      expect(instance.elements).toHaveLength(2)
      expect(instance.firstElement).toBeInstanceOf(HTMLSpanElement)
    })

    it('offset returns position in host for fragment component', () => {
      const Component = defineComponent({
        render: () => hFragment([h('span')]),
        state: () => ({})
      })

      mountDom.mockImplementation(simulateMountDom)
      const instance = new Component()
      const hostEl = document.createElement('div')

      hostEl.append(document.createElement('p'))
      hostEl.append(document.createElement('p'))
      instance.mount(hostEl)

      expect(instance.offset).toBe(2)
    })
  })

  describe('custom methods', () => {
    it('attaches methods to component instance', () => {
      const onClick = vi.fn()
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({}),
        onClick
      })

      const instance = new Component();
      (instance as unknown as { onClick: () => void }).onClick()

      expect(onClick).toHaveBeenCalledOnce()
    })

    it('methods have access to state via this', () => {
      let capturedState: unknown = null
      const Component = defineComponent({
        render: () => h('div'),
        state: () => ({ count: 42 }),
        logState(this: { state: { count: number } }) {
          capturedState = this.state.count
        }
      })

      const instance = new Component();
      (instance as unknown as { logState: () => void }).logState()

      expect(capturedState).toBe(42)
    })

    it('throws when method name conflicts with static property', () => {
      expect(() => defineComponent({
        render: () => h('div'),
        state: () => ({}),
        name: () => {}
      })).toThrow('Method "name()" already exists in the component')
    })
  })

  describe('integration', () => {
    it('full lifecycle: mount → updateState → unmount', async () => {
      const { mountDom: realMountDom } = await vi.importActual<typeof import('../mount-dom')>('../mount-dom')
      const { patchDOM: realPatchDOM } = await vi.importActual<typeof import('../patch-dom')>('../patch-dom')
      const { destroyDom: realDestroyDom } = await vi.importActual<typeof import('../destroy-dom')>('../destroy-dom')

      mountDom.mockImplementation(realMountDom)
      patchDOM.mockImplementation(realPatchDOM)
      destroyDom.mockImplementation(realDestroyDom)

      const Component = defineComponent({
        render() {
          return h('p', {}, [String((this.state as unknown as { count: number }).count)])
        },
        state: () => ({ count: 0 })
      })

      const instance = new Component()
      const hostEl = document.createElement('div')
      instance.mount(hostEl)

      expect(hostEl.innerHTML).toContain('0')
      expect(instance.elements).toHaveLength(1)

      instance.updateState({ count: 1 })

      expect(hostEl.innerHTML).toContain('1')
      expect(instance.state).toEqual({ count: 1 })

      instance.unmount()

      expect(instance.hostEl).toBeNull()
      expect(hostEl.innerHTML).toBe('')
    })
  })
})
