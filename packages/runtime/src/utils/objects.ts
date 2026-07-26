type ObjectsDiff = {
  added: string[]
  removed: string[]
  updated: string[]
}

export const entries = <T extends object, K extends keyof T>(obj: T): [K, T[K]][] => {
  return Object.entries(obj) as [K, T[K]][]
}

export const objectsDiff = (oldObj: object, newObj: object): ObjectsDiff => {
  const oldKeys = Object.keys(oldObj)
  const newKeys = Object.keys(newObj)

  return {
    added: newKeys.filter((k) => !oldKeys.includes(k)),
    removed: oldKeys.filter(k => !newKeys.includes(k)),
    updated: newKeys.filter(
      (k) => k in oldObj && (oldObj as Record<string, unknown>)[k] !== (newObj as Record<string, unknown>)[k]
    ),
  }
}

export const hasOwnProperty = <T extends object>(obj: T, prop: string): boolean => {
  return Object.prototype.hasOwnProperty.call(obj, prop)
}
