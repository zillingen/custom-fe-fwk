import type { VNodeProps } from './h.types'
import { entries } from './utils/objects'

export const setAttributes = (el: HTMLElement, attrs: Omit<VNodeProps, 'on'>): void => {
  const { class: className, style, ...otherAttrs } = attrs

  if (className) {
    setClass(el, className)
  }

  if (style) {
    entries((style)).forEach(([prop, value]) => {
      setStyle(el, prop, value)
    })
  }

  for (const [name, value] of Object.entries(otherAttrs)) {
    setAttribute(el, name, value)
  }
}

export const setClass = (el: HTMLElement, className: unknown): void => {
  el.className = ''

  if (typeof className === 'string') {
    el.className = className
  }

  if (Array.isArray(className)) {
    el.classList.add(...className)
  }
}

export const setStyle = (el: HTMLElement, name: string, value: string | null): void => {
  el.style.setProperty(name, value)
}

export const removeStyle = (el: HTMLElement, name: string): void => {
  el.style.removeProperty(name)
}

export const setAttribute = (el: HTMLElement, name: string, value: unknown): void => {
  if (value === null) {
    removeAttribute(el, name)
  } else {
    el.setAttribute(name, String(value))
  }
}

export const removeAttribute = (el: HTMLElement, name: string): void => {
  el.removeAttribute(name)
}