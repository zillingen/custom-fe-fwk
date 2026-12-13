import { describe, expect, it, vi } from 'vitest'
import type { ComponentClass } from '../../component'
import type { EventHandler, VComponentNode, VElementNode } from '../../h.types'
import { extractPropsAndEvents } from '../props'

const elementNode = (props?: VElementNode['props']): VElementNode =>
  props === undefined
    ? { type: 'element', tag: 'div' }
    : { type: 'element', tag: 'div', props }

const componentNode = (props?: VComponentNode['props']): VComponentNode => {
  const tag = class {} as unknown as ComponentClass

  return props === undefined
    ? { type: 'component', tag }
    : { type: 'component', tag, props }
}

describe('extractPropsAndEvents', () => {
  it('splits events and props of an element node', () => {
    const handler: EventHandler = vi.fn()

    const { events, props } = extractPropsAndEvents(
      elementNode({
        id: 'btn',
        class: 'primary',
        on: { click: handler },
      })
    )

    expect(events).toEqual({ click: handler })
    expect(props).toEqual({ id: 'btn', class: 'primary' })
  })

  it('splits events and props of a component node', () => {
    const handler: EventHandler = vi.fn()

    const { events, props } = extractPropsAndEvents(
      componentNode({
        title: 'Search',
        on: { search: handler },
      })
    )

    expect(events).toEqual({ search: handler })
    expect(props).toEqual({ title: 'Search' })
  })

  it('returns empty events when the on prop is missing', () => {
    const { events, props } = extractPropsAndEvents(
      elementNode({ id: 'btn' })
    )

    expect(events).toEqual({})
    expect(props).toEqual({ id: 'btn' })
  })

  it('returns empty props when only events are provided', () => {
    const handler: EventHandler = vi.fn()

    const { events, props } = extractPropsAndEvents(
      elementNode({ on: { click: handler } })
    )

    expect(events).toEqual({ click: handler })
    expect(props).toEqual({})
  })

  it('returns empty events and props when props are undefined', () => {
    const { events, props } = extractPropsAndEvents(elementNode())

    expect(events).toEqual({})
    expect(props).toEqual({})
  })

  it('keeps custom event names', () => {
    const handler: EventHandler = vi.fn()

    const { events } = extractPropsAndEvents(
      componentNode({ on: { 'custom-event': handler } })
    )

    expect(events).toEqual({ 'custom-event': handler })
  })

  it('does not mutate the original props', () => {
    const handler: EventHandler = vi.fn()
    const vdom = elementNode({ id: 'btn', on: { click: handler } })

    const { props } = extractPropsAndEvents(vdom)

    expect(vdom.props).toEqual({ id: 'btn', on: { click: handler } })
    expect(props).not.toBe(vdom.props)
  })
})
