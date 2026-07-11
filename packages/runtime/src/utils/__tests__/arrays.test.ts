import { describe, expect, it, test } from 'vitest'
import { arraysDiff, arraysDiffSequence, withoutNulls } from '../arrays'

test('withoutNulls', () => {
  const sampleArray = [1, null, 3, 4, undefined, 5]
  expect(withoutNulls(sampleArray)).toEqual([1,3,4,5])
})

describe('arraysDiff', () => {
  it('returns empty added and removed when arrays are the same', () => {
    expect(arraysDiff([1, 2, 3], [1, 2, 3])).toEqual({ added: [], removed: [] })
  })

  it('returns added items', () => {
    expect(arraysDiff([1, 2], [1, 2, 3, 4])).toEqual({ added: [3, 4], removed: [] })
  })

  it('returns removed items', () => {
    expect(arraysDiff([1, 2, 3, 4], [1, 2])).toEqual({ added: [], removed: [3, 4] })
  })

  it('returns both added and removed items', () => {
    expect(arraysDiff([1, 2, 3], [2, 3, 4])).toEqual({ added: [4], removed: [1] })
  })

  it('treats all items as added when old array is empty', () => {
    expect(arraysDiff([], [1, 2])).toEqual({ added: [1, 2], removed: [] })
  })

  it('treats all items as removed when new array is empty', () => {
    expect(arraysDiff([1, 2], [])).toEqual({ added: [], removed: [1, 2] })
  })

  it('returns empty added and removed when both arrays are empty', () => {
    expect(arraysDiff([], [])).toEqual({ added: [], removed: [] })
  })

  it('works with strings', () => {
    expect(arraysDiff(['a', 'b'], ['b', 'c'])).toEqual({ added: ['c'], removed: ['a'] })
  })

  it('handles duplicates present only in one array', () => {
    expect(arraysDiff([1, 1, 2], [2, 2, 3])).toEqual({ added: [3], removed: [1, 1] })
  })
})

describe('arraysDiffSequence', () => {
  it('returns all noops when arrays are identical', () => {
    expect(arraysDiffSequence([1, 2, 3], [1, 2, 3])).toEqual([
      { op: 'noop', item: 1, originalIndex: 0, index: 0 },
      { op: 'noop', item: 2, originalIndex: 1, index: 1 },
      { op: 'noop', item: 3, originalIndex: 2, index: 2 },
    ])
  })

  it('returns adds when new array has extra items at the end', () => {
    expect(arraysDiffSequence([1, 2], [1, 2, 3])).toEqual([
      { op: 'noop', item: 1, originalIndex: 0, index: 0 },
      { op: 'noop', item: 2, originalIndex: 1, index: 1 },
      { op: 'add', item: 3, index: 2 },
    ])
  })

  it('returns adds when new array has extra items at the beginning', () => {
    expect(arraysDiffSequence([1, 2], [3, 1, 2])).toEqual([
      { op: 'add', item: 3, index: 0 },
      { op: 'noop', item: 1, originalIndex: 0, index: 1 },
      { op: 'noop', item: 2, originalIndex: 1, index: 2 },
    ])
  })

  it('returns removes when new array is shorter', () => {
    expect(arraysDiffSequence([1, 2, 3], [1, 2])).toEqual([
      { op: 'noop', item: 1, originalIndex: 0, index: 0 },
      { op: 'noop', item: 2, originalIndex: 1, index: 1 },
      { op: 'remove', item: 3, index: 2 },
    ])
  })

  it('returns all removes when new array is empty', () => {
    expect(arraysDiffSequence([1, 2], [])).toEqual([
      { op: 'remove', item: 1, index: 0 },
      { op: 'remove', item: 2, index: 0 },
    ])
  })

  it('returns all adds when old array is empty', () => {
    expect(arraysDiffSequence([], [1, 2])).toEqual([
      { op: 'add', item: 1, index: 0 },
      { op: 'add', item: 2, index: 1 },
    ])
  })

  it('returns empty sequence when both arrays are empty', () => {
    expect(arraysDiffSequence([], [])).toEqual([])
  })

  it('returns move when item is reordered to the front', () => {
    expect(arraysDiffSequence([1, 2, 3], [3, 1, 2])).toEqual([
      { op: 'move', item: 3, originalIndex: 2, from: 2, index: 0 },
      { op: 'noop', item: 1, originalIndex: 0, index: 1 },
      { op: 'noop', item: 2, originalIndex: 1, index: 2 },
    ])
  })

  it('returns move when item is reordered to the back', () => {
    expect(arraysDiffSequence([1, 2, 3], [2, 3, 1])).toEqual([
      { op: 'move', item: 2, originalIndex: 1, from: 1, index: 0 },
      { op: 'move', item: 3, originalIndex: 2, from: 2, index: 1 },
      { op: 'noop', item: 1, originalIndex: 0, index: 2 },
    ])
  })

  it('returns move when adjacent items are swapped', () => {
    expect(arraysDiffSequence([1, 2, 3], [2, 1, 3])).toEqual([
      { op: 'move', item: 2, originalIndex: 1, from: 1, index: 0 },
      { op: 'noop', item: 1, originalIndex: 0, index: 1 },
      { op: 'noop', item: 3, originalIndex: 2, index: 2 },
    ])
  })

  it('returns mix of removes and adds', () => {
    expect(arraysDiffSequence([1, 2, 3], [2, 4])).toEqual([
      { op: 'remove', item: 1, index: 0 },
      { op: 'noop', item: 2, originalIndex: 1, index: 0 },
      { op: 'remove', item: 3, index: 1 },
      { op: 'add', item: 4, index: 1 },
    ])
  })

  it('uses custom equalsFn for object identity', () => {
    const a = { id: 1 }
    const b = { id: 2 }
    const c = { id: 3 }
    const equalsById = (x: unknown, y: unknown) =>
      (x as { id: number }).id === (y as { id: number }).id

    expect(arraysDiffSequence([a, b], [b, c], equalsById)).toEqual([
      { op: 'remove', item: a, index: 0 },
      { op: 'noop', item: b, originalIndex: 1, index: 0 },
      { op: 'add', item: c, index: 1 },
    ])
  })

  it('preserves original indices after removals and moves', () => {
    const result = arraysDiffSequence([1, 2, 3, 4], [4, 2])

    const noops = result.filter((r) => r.op === 'noop')
    const moves = result.filter((r) => r.op === 'move')
    const removes = result.filter((r) => r.op === 'remove')

    expect(noops).toEqual([
      { op: 'noop', item: 2, originalIndex: 1, index: 1 },
    ])

    expect(moves).toEqual([
      { op: 'move', item: 4, originalIndex: 3, from: 2, index: 0 },
    ])

    expect(removes).toEqual([
      { op: 'remove', item: 1, index: 0 },
      { op: 'remove', item: 3, index: 2 },
    ])
  })

  it('preserves original indices with string arrays', () => {
    expect(arraysDiffSequence(['a', 'b', 'c'], ['c', 'a'])).toEqual([
      { op: 'move', item: 'c', originalIndex: 2, from: 2, index: 0 },
      { op: 'noop', item: 'a', originalIndex: 0, index: 1 },
      { op: 'remove', item: 'b', index: 2 },
    ])
  })
})