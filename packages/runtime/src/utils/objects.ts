type AddedKeys<O, N> = Exclude<keyof N, keyof O>
type RemovedKeys<O, N> = Exclude<keyof O, keyof N>
type UpdatedKeys<O, N> = keyof O & keyof N

type ObjectsDiff<O, N> = {
  added: AddedKeys<O, N>[],
  removed: RemovedKeys<O, N>[],
  updated: UpdatedKeys<O, N>[]
}

export const entries = <T extends object, K extends keyof T>(obj: T): [K, T[K]][] => {
  return Object.entries(obj) as [K, T[K]][]
}

export const objectsDiff = <O extends object, N extends object>(oldObj: O, newObj: N): ObjectsDiff<O, N> => {
  const oldKeys = Object.keys(oldObj)
  const newKeys = Object.keys(newObj)

  return {
    added: newKeys.filter((k) => !oldKeys.includes(k)) as AddedKeys<O, N>[],
    removed: oldKeys.filter(k => !newKeys.includes(k)) as RemovedKeys<O, N>[],
    updated: newKeys.filter(
      (k) => k in oldObj && (oldObj as Record<string, unknown>)[k] !== (newObj as Record<string, unknown>)[k]
    ) as UpdatedKeys<O, N>[]
  }
}