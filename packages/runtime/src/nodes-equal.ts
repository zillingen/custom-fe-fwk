import { DOM_TYPES } from './h'
import type { VNode } from './h.types'

export const areNodesEqual = (nodeOne: VNode, nodeTwo: VNode): boolean => {
  if (nodeOne.type !== nodeTwo.type) {
    return false
  }

  if (nodeOne.type === DOM_TYPES.ELEMENT && nodeTwo.type === DOM_TYPES.ELEMENT) {
    const { tag: tagOne } = nodeOne
    const { tag: tagTwo } = nodeTwo

    return tagOne === tagTwo
  }

  return true
}
