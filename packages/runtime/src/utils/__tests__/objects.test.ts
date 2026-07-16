import { expect, describe, it, test } from 'vitest'
import { entries, objectsDiff, hasOwnProperty } from '../objects'

test('entries', () => {
  const sampleObj = {
    name: 'User1',
    age: 30,
    active: true
  }

  expect(entries(sampleObj)).toEqual(Object.entries(sampleObj))
})

describe('objectsDiff', () => {
  it('returns empty diff for both empty objects', () => {
    expect(objectsDiff({}, {})).toEqual({ added: [], removed: [], updated: [] })
  })

  it('returns empty diff when nothing changed', () => {
    expect(objectsDiff({ a: 1, b: 2 }, { a: 1, b: 2 })).toEqual({
      added: [],
      removed: [],
      updated: []
    })
  })

  it('detects added keys', () => {
    expect(objectsDiff({ a: 1 }, { a: 1, b: 2 })).toEqual({
      added: ['b'],
      removed: [],
      updated: []
    })
  })

  it('detects removed keys', () => {
    expect(objectsDiff({ a: 1, b: 2 }, { a: 1 })).toEqual({
      added: [],
      removed: ['b'],
      updated: []
    })
  })

  it('detects updated values', () => {
    expect(objectsDiff({ a: 1, b: 2 }, { a: 1, b: 3 })).toEqual({
      added: [],
      removed: [],
      updated: ['b']
    })
  })

  it('detects mixed added, removed, and updated', () => {
    expect(objectsDiff({ a: 1, b: 2 }, { b: 3, c: 4 })).toEqual({
      added: ['c'],
      removed: ['a'],
      updated: ['b']
    })
  })

  it('detects type change as update', () => {
    expect(objectsDiff({ x: '1' }, { x: 1 })).toEqual({
      added: [],
      removed: [],
      updated: ['x']
    })
  })
})

describe('hasOwnProperty', () => {
  it('returns true for own property', () => {
    expect(hasOwnProperty({ a: 1 }, 'a')).toBe(true)
  })

  it('returns false for inherited property', () => {
    expect(hasOwnProperty({ a: 1 }, 'toString')).toBe(false)
  })

  it('returns false for non-existent property', () => {
    expect(hasOwnProperty({ a: 1 }, 'b')).toBe(false)
  })

  it('returns false for empty object', () => {
    expect(hasOwnProperty({}, 'anything')).toBe(false)
  })
})
