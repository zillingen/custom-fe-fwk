import { expect, describe, it } from 'vitest'
import { areNodesEqual } from '../nodes-equal'
import { h, hString } from '../h'

describe('areNodesEqual', () => {
  it('returns true for two text nodes with the same value', () => {
    expect(areNodesEqual(hString('hello'), hString('hello'))).toBe(true)
  })

  it('returns true for two text nodes with different values (type-only comparison)', () => {
    expect(areNodesEqual(hString('hello'), hString('world'))).toBe(true)
  })

  it('returns false when comparing an element node to a text node', () => {
    expect(areNodesEqual(h('p'), hString('text'))).toBe(false)
  })

  it('returns false for <p> and <div> elements (different tag)', () => {
    expect(areNodesEqual(h('p'), h('div'))).toBe(false)
  })

  it('returns true for two <p> elements with different text content (tag-only comparison)', () => {
    expect(areNodesEqual(h('p', {}, ['hello']), h('p', {}, ['world']))).toBe(true)
  })
})
