export const ARRAY_DIFF_OP = {
  ADD: 'add',
  REMOVE: 'remove',
  MOVE: 'move',
  NOOP: 'noop'
} as const

type EqualsFn<T> = (a: T, b: T) => boolean

type ArrayDiffOperation<T> =
  | { op: typeof ARRAY_DIFF_OP.ADD; item: T; index: number }
  | { op: typeof ARRAY_DIFF_OP.REMOVE; item: T; index: number }
  | { op: typeof ARRAY_DIFF_OP.MOVE; item: T; originalIndex: number; from: number; index: number }
  | { op: typeof ARRAY_DIFF_OP.NOOP; item: T; originalIndex: number; index: number }

export const withoutNulls = <T extends unknown | null | undefined>(arr: T[]): NonNullable<T>[] => arr.filter((el) => el != null)

export const arraysDiff = <T>(oldArray: T[], newArray: T[]): { added: T[], removed: T[] } => {
  return {
    added: newArray.filter((newItem) => !oldArray.includes(newItem)),
    removed: oldArray.filter((oldItem) => !newArray.includes(oldItem)),
  }
}

export const arraysDiffSequence = <T>(
  oldArray: T[],
  newArray: T[],
  equalsFn: EqualsFn<T> = (a, b) => a === b
): ArrayDiffOperation<T>[] => {
  const sequence: ArrayDiffOperation<T>[] = []
  const array = new ArrayWithOriginalIndices(oldArray, equalsFn)

  for (let index = 0; index < newArray.length; index++) {
    if (array.isRemoval(index, newArray)) {
      sequence.push(array.removeItem(index))
      index--
      continue
    }

    if (array.isNoop(index, newArray)) {
      sequence.push(array.noopItem(index))
      continue
    }

    const item = newArray[index]!

    if (array.isAddition(item, index)) {
      sequence.push(array.addItem(item, index))
      continue
    }

    sequence.push(array.moveItem(item, index))
  }

  sequence.push(...array.removeItemsAfter(newArray.length))

  return sequence
}

class ArrayWithOriginalIndices<T> {
  #array: T[] = []
  #originalIndices: number[] = []
  #equalsFn: EqualsFn<T>

  constructor(array: T[], equalsFn: EqualsFn<T>) {
    this.#array = [...array]
    this.#originalIndices = array.map((_, i) => i)
    this.#equalsFn = equalsFn
  }

  get length() {
    return this.#array.length
  }

  isRemoval(index: number, newArray: T[]) {
    if (index >= this.length) {
      return false
    }

    const item = this.#array[index]!
    const indexInNewArray = newArray.findIndex((newItem) => 
      this.#equalsFn(item, newItem)
    )

    return indexInNewArray === -1
  }

  isNoop(index: number, newArray: T[]) {
    if (index >= this.length) {
      return false
    }

    const item = this.#array[index]!
    const newItem = newArray[index]

    return this.#equalsFn(item, newItem!)
  }

  isAddition(item: T, fromIndex: number) {
    return this.findIndexFrom(item, fromIndex) === -1
  }

  findIndexFrom(item: T, fromIndex: number) {
    for (let i = fromIndex; i < this.length; i++) {
      if (this.#equalsFn(item, this.#array[i]!)) {
        return i
      }
    }

    return -1
  }

  originalIndexAt(index: number) {
    return this.#originalIndices[index]
  }

  removeItem(index: number) {
    const operation = {
      op: ARRAY_DIFF_OP.REMOVE,
      index,
      item: this.#array[index]!,
    }

    this.#array.splice(index, 1)
    this.#originalIndices.splice(index, 1)

    return operation
  }

  noopItem(index: number) {
    return {
      op: ARRAY_DIFF_OP.NOOP,
      originalIndex: this.originalIndexAt(index)!,
      index,
      item: this.#array[index]!
    }
  }

  addItem(item: T, index: number) {
    const operation = {
      op: ARRAY_DIFF_OP.ADD,
      index,
      item,
    }

    this.#array.splice(index, 0, item)
    this.#originalIndices.splice(index, 0, -1)

    return operation
  }

  moveItem(item: T, toIndex: number) {
    const fromIndex = this.findIndexFrom(item, toIndex)

    const operation = {
      op: ARRAY_DIFF_OP.MOVE,
      originalIndex: this.originalIndexAt(fromIndex)!,
      from: fromIndex,
      index: toIndex,
      item: this.#array[fromIndex]!,
    }

    const [_item] = this.#array.splice(fromIndex, 1)
    this.#array.splice(toIndex, 0, _item!)

    const [originalIndex] = this.#originalIndices.splice(fromIndex, 1)
    this.#originalIndices.splice(toIndex, 0, originalIndex!)

    return operation
  }

  removeItemsAfter(index: number) {
    const operations = []

    while (this.length > index) {
      operations.push(this.removeItem(index))
    }

    return operations
  }
}
