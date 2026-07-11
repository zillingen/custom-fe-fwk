import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { h, hString, hFragment } from '../h'
import { mountDom } from '../mount-dom'
import { patchDOM } from '../patch-dom'

describe('patchDOM', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  describe('Different type replacement', () => {
    it('replaces text with element', () => {
      const oldVdom = hString('old text')
      mountDom(oldVdom, container)
      const newVdom = h('span', {}, ['new element'])

      patchDOM(oldVdom, newVdom, container)

      expect(container.textContent).toBe('new element')
      expect(container.querySelector('span')).toBeTruthy()
      expect(oldVdom.el).toBeUndefined()
      expect(newVdom.el).toBeInstanceOf(HTMLElement)
    })

    it('replaces element with text', () => {
      const oldVdom = h('div', { id: 'old' }, ['old'])
      mountDom(oldVdom, container)
      const newVdom = hString('new text')

      patchDOM(oldVdom, newVdom, container)

      expect(container.textContent).toBe('new text')
      expect(container.querySelector('div')).toBeNull()
      expect(oldVdom.el).toBeUndefined()
      expect(newVdom.el).toBeInstanceOf(Text)
    })

    it('replaces element with different tag', () => {
      const oldVdom = h('div', { id: 'old-tag' }, ['div content'])
      mountDom(oldVdom, container)
      const newVdom = h('span', { id: 'new-tag' }, ['span content'])

      patchDOM(oldVdom, newVdom, container)

      expect(container.querySelector('div')).toBeNull()
      const span = container.querySelector('span')
      expect(span).toBeTruthy()
      expect(span?.id).toBe('new-tag')
      expect(span?.textContent).toBe('span content')
      expect(oldVdom.el).toBeUndefined()
      expect(newVdom.el).toBeInstanceOf(HTMLElement)
    })

    it('replaces text with fragment', () => {
      const oldVdom = hString('old')
      mountDom(oldVdom, container)
      const newVdom = hFragment([
        h('div', {}, ['first']),
        h('div', {}, ['second'])
      ])

      patchDOM(oldVdom, newVdom, container)

      expect(container.querySelectorAll('div').length).toBe(2)
      expect(oldVdom.el).toBeUndefined()
      expect(newVdom.el).toBe(container)
    })
  })

  describe('Text node patching', () => {
    it('updates text content when value changes', () => {
      const oldVdom = hString('old text')
      mountDom(oldVdom, container)
      const newVdom = hString('new text')

      patchDOM(oldVdom, newVdom, container)

      expect(container.textContent).toBe('new text')
      expect(newVdom.el).toBe(oldVdom.el)
      expect(newVdom.el?.nodeValue).toBe('new text')
    })

    it('does not update DOM when text value is the same', () => {
      const oldVdom = hString('same text')
      mountDom(oldVdom, container)
      const textNode = oldVdom.el
      const newVdom = hString('same text')

      patchDOM(oldVdom, newVdom, container)

      expect(container.textContent).toBe('same text')
      expect(newVdom.el).toBe(textNode)
    })
  })

  describe('Element patching — Attributes', () => {
    it('adds new attributes', () => {
      const oldVdom = h('div', { id: 'test' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { id: 'test', 'data-value': '42', name: 'input-name' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.getAttribute('data-value')).toBe('42')
      expect(el.getAttribute('name')).toBe('input-name')
      expect(el.id).toBe('test')
    })

    it('removes attributes', () => {
      const oldVdom = h('div', { id: 'test', 'data-value': '42' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { id: 'test' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.hasAttribute('data-value')).toBe(false)
      expect(el.id).toBe('test')
    })

    it('updates attribute values', () => {
      const oldVdom = h('a', { href: '#old' })
      mountDom(oldVdom, container)
      const newVdom = h('a', { href: '#new' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('a')!
      expect(el.getAttribute('href')).toBe('#new')
    })

    it('removes attribute when set to null', () => {
      const oldVdom = h('input', { disabled: true, placeholder: 'hello' })
      mountDom(oldVdom, container)
      const newVdom = h('input', { disabled: null, placeholder: 'hello' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('input')!
      expect(el.hasAttribute('disabled')).toBe(false)
      expect(el.placeholder).toBe('hello')
    })
  })

  describe('Element patching — Classes', () => {
    it('adds classes (string)', () => {
      const oldVdom = h('div', { class: 'foo' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: 'foo bar baz' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('foo')).toBe(true)
      expect(el.classList.contains('bar')).toBe(true)
      expect(el.classList.contains('baz')).toBe(true)
    })

    it('adds classes (array)', () => {
      const oldVdom = h('div', { class: ['foo'] })
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: ['foo', 'bar'] })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('foo')).toBe(true)
      expect(el.classList.contains('bar')).toBe(true)
    })

    it('removes classes', () => {
      const oldVdom = h('div', { class: 'foo bar' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: 'foo' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('foo')).toBe(true)
      expect(el.classList.contains('bar')).toBe(false)
    })

    it('replaces all classes', () => {
      const oldVdom = h('div', { class: 'old-a old-b' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: 'new-x new-y' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('new-x')).toBe(true)
      expect(el.classList.contains('new-y')).toBe(true)
      expect(el.classList.contains('old-a')).toBe(false)
      expect(el.classList.contains('old-b')).toBe(false)
    })

    it('handles class change from string to array', () => {
      const oldVdom = h('div', { class: 'foo bar' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: ['foo', 'baz'] })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('foo')).toBe(true)
      expect(el.classList.contains('bar')).toBe(false)
      expect(el.classList.contains('baz')).toBe(true)
    })
  })

  describe('Element patching — Inline Styles', () => {
    it('adds style properties', () => {
      const oldVdom = h('div', { style: { color: 'red' } })
      mountDom(oldVdom, container)
      const newVdom = h('div', { style: { color: 'red', 'font-size': '16px' } })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div') as HTMLElement
      expect(el.style.color).toBe('red')
      expect(el.style.fontSize).toBe('16px')
    })

    it('removes style properties when set to null', () => {
      const oldVdom = h('div', { style: { color: 'red', margin: '10px' } })
      mountDom(oldVdom, container)
      const newVdom = h('div', { style: { color: 'red', margin: null } })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div') as HTMLElement
      expect(el.style.color).toBe('red')
      expect(el.style.margin).toBe('')
    })

    it('updates style property values', () => {
      const oldVdom = h('div', { style: { width: '100px' } })
      mountDom(oldVdom, container)
      const newVdom = h('div', { style: { width: '200px' } })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div') as HTMLElement
      expect(el.style.width).toBe('200px')
    })

    it('handles empty style to new style', () => {
      const oldVdom = h('div', {})
      mountDom(oldVdom, container)
      const newVdom = h('div', { style: { 'background-color': 'blue' } })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div') as HTMLElement
      expect(el.style.backgroundColor).toBe('blue')
    })
  })

  describe('Element patching — Events', () => {
    it('adds event listener', () => {
      const oldVdom = h('button', { on: {} })
      mountDom(oldVdom, container)
      const handler = vi.fn()
      const newVdom = h('button', { on: { click: handler } })

      patchDOM(oldVdom, newVdom, container)

      const button = container.querySelector('button')!
      button.click()
      expect(handler).toHaveBeenCalledTimes(1)
    })

    it('removes event listener', () => {
      const oldHandler = vi.fn()
      const oldVdom = h('button', { on: { click: oldHandler } })
      mountDom(oldVdom, container)
      const newVdom = h('button', { on: {} })

      patchDOM(oldVdom, newVdom, container)

      const button = container.querySelector('button')!
      button.click()
      expect(oldHandler).not.toHaveBeenCalled()
    })

    it('replaces event listener', () => {
      const oldHandler = vi.fn()
      const newHandler = vi.fn()
      const oldVdom = h('button', { on: { click: oldHandler } })
      mountDom(oldVdom, container)
      const newVdom = h('button', { on: { click: newHandler } })

      patchDOM(oldVdom, newVdom, container)

      const button = container.querySelector('button')!
      button.click()
      expect(oldHandler).not.toHaveBeenCalled()
      expect(newHandler).toHaveBeenCalledTimes(1)
    })

    it('does not affect other event types', () => {
      const clickHandler = vi.fn()
      const mouseenterHandler = vi.fn()
      const oldVdom = h('div', { on: { click: clickHandler } })
      mountDom(oldVdom, container)
      const newVdom = h('div', { on: { click: clickHandler, mouseenter: mouseenterHandler } })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      el.click()
      el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
      expect(clickHandler).toHaveBeenCalledTimes(1)
      expect(mouseenterHandler).toHaveBeenCalledTimes(1)
    })

    it('patching events does not break attributes', () => {
      const oldVdom = h('button', { id: 'btn', class: 'old', on: {} })
      mountDom(oldVdom, container)
      const handler = vi.fn()
      const newVdom = h('button', { id: 'btn', class: 'new', on: { click: handler } })

      patchDOM(oldVdom, newVdom, container)

      const button = container.querySelector('button')!
      expect(button.id).toBe('btn')
      expect(button.classList.contains('new')).toBe(true)
      expect(button.classList.contains('old')).toBe(false)
      button.click()
      expect(handler).toHaveBeenCalledTimes(1)
    })
  })

  describe('Children patching — ADD', () => {
    it('adds child at the end', () => {
      const oldVdom = h('ul', {}, [
        h('li', {}, ['Item 1']),
        h('li', {}, ['Item 2'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', {}, ['Item 1']),
        h('li', {}, ['Item 2']),
        h('li', {}, ['Item 3'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items.length).toBe(3)
      expect(items[2]?.textContent).toBe('Item 3')
    })

    it('adds child at the beginning', () => {
      const oldVdom = h('ul', {}, [
        h('li', {}, ['Item 2']),
        h('li', {}, ['Item 3'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', {}, ['Item 1']),
        h('li', {}, ['Item 2']),
        h('li', {}, ['Item 3'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items.length).toBe(3)
      expect(items[0]?.textContent).toBe('Item 1')
      expect(items[1]?.textContent).toBe('Item 2')
    })
  })

  describe('Children patching — REMOVE', () => {
    it('removes a child', () => {
      const oldVdom = h('ul', {}, [
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '2' }, ['Item 2']),
        h('li', { 'data-id': '3' }, ['Item 3'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '3' }, ['Item 3'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items.length).toBe(2)
      expect(items[0]?.getAttribute('data-id')).toBe('1')
      expect(items[1]?.getAttribute('data-id')).toBe('3')
    })

    it('removes all children', () => {
      const oldVdom = h('ul', {}, [
        h('li', {}, ['Item 1']),
        h('li', {}, ['Item 2'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [])

      patchDOM(oldVdom, newVdom, container)

      expect(container.querySelectorAll('li').length).toBe(0)
    })
  })

  describe('Children patching — MOVE', () => {
    it('moves child to different position', () => {
      const oldVdom = h('ul', {}, [
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '2' }, ['Item 2']),
        h('li', { 'data-id': '3' }, ['Item 3'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', { 'data-id': '3' }, ['Item 3']),
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '2' }, ['Item 2'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items.length).toBe(3)
      expect(items[0]?.getAttribute('data-id')).toBe('3')
      expect(items[1]?.getAttribute('data-id')).toBe('1')
      expect(items[2]?.getAttribute('data-id')).toBe('2')
    })

    it('moves child to the end', () => {
      const oldVdom = h('ul', {}, [
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '2' }, ['Item 2']),
        h('li', { 'data-id': '3' }, ['Item 3'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', { 'data-id': '2' }, ['Item 2']),
        h('li', { 'data-id': '3' }, ['Item 3']),
        h('li', { 'data-id': '1' }, ['Item 1'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items[0]?.getAttribute('data-id')).toBe('2')
      expect(items[1]?.getAttribute('data-id')).toBe('3')
      expect(items[2]?.getAttribute('data-id')).toBe('1')
    })
  })

  describe('Children patching — NOOP', () => {
    it('does not modify DOM when children are unchanged', () => {
      const oldVdom = h('ul', {}, [
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '2' }, ['Item 2'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', { 'data-id': '1' }, ['Item 1']),
        h('li', { 'data-id': '2' }, ['Item 2'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items.length).toBe(2)
      expect(items[0]?.getAttribute('data-id')).toBe('1')
      expect(items[1]?.getAttribute('data-id')).toBe('2')
    })

    it('patches children recursively on NOOP when text changes', () => {
      const oldVdom = h('ul', {}, [
        h('li', {}, [hString('old')]),
        h('li', {}, [hString('keep')])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', {}, [hString('new')]),
        h('li', {}, [hString('keep')])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items[0]?.textContent).toBe('new')
      expect(items[1]?.textContent).toBe('keep')
    })
  })

  describe('Children patching — Mixed operations', () => {
    it('handles add, remove and move together', () => {
      const oldVdom = h('ul', {}, [
        h('li', { 'data-id': 'a' }, ['a']),
        h('li', { 'data-id': 'b' }, ['b']),
        h('li', { 'data-id': 'c' }, ['c'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('ul', {}, [
        h('li', { 'data-id': 'b' }, ['b']),
        h('li', { 'data-id': 'c' }, ['c']),
        h('li', { 'data-id': 'd' }, ['d'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const items = container.querySelectorAll('li')
      expect(items.length).toBe(3)
      expect(items[0]?.getAttribute('data-id')).toBe('b')
      expect(items[1]?.getAttribute('data-id')).toBe('c')
      expect(items[2]?.getAttribute('data-id')).toBe('d')
    })

    it('replaces child element with different tag keeping position', () => {
      const oldVdom = h('div', {}, [
        hString('before'),
        h('span', { 'data-id': 'old' }, ['old span']),
        hString('after')
      ])
      mountDom(oldVdom, container)
      const newVdom = h('div', {}, [
        hString('before'),
        h('p', { 'data-id': 'new' }, ['new paragraph']),
        hString('after')
      ])

      patchDOM(oldVdom, newVdom, container)

      const parent = container.querySelector('div')!
      expect(parent.querySelector('span')).toBeNull()
      const p = parent.querySelector('p')
      expect(p).toBeTruthy()
      expect(p?.getAttribute('data-id')).toBe('new')
      expect(p?.textContent).toBe('new paragraph')

      const children = parent.childNodes
      expect(children[0]?.textContent).toBe('before')
      expect(children[1]).toBe(p)
      expect(children[2]?.textContent).toBe('after')
    })

    it('patches deeply nested text nodes', () => {
      const oldVdom = h('div', {}, [
        h('section', {}, [
          h('h1', {}, [hString('Old Title')]),
          h('p', {}, [hString('Old paragraph')])
        ])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('div', {}, [
        h('section', {}, [
          h('h1', {}, [hString('New Title')]),
          h('p', {}, [hString('New paragraph')])
        ])
      ])

      patchDOM(oldVdom, newVdom, container)

      expect(container.querySelector('h1')?.textContent).toBe('New Title')
      expect(container.querySelector('p')?.textContent).toBe('New paragraph')
    })
  })

  describe('Fragment children', () => {
    it('handles fragment children inside element (flattened)', () => {
      const oldVdom = h('div', {}, [
        h('span', {}, ['static'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('div', {}, [
        h('span', {}, ['static']),
        hFragment([
          h('p', {}, ['from fragment 1']),
          h('p', {}, ['from fragment 2'])
        ])
      ])

      patchDOM(oldVdom, newVdom, container)

      const paragraphs = container.querySelectorAll('p')
      expect(paragraphs.length).toBe(2)
      expect(paragraphs[0]?.textContent).toBe('from fragment 1')
      expect(paragraphs[1]?.textContent).toBe('from fragment 2')
    })

    it('handles nested fragments in children', () => {
      const oldVdom = h('div', {}, [])
      mountDom(oldVdom, container)
      const newVdom = h('div', {}, [
        hFragment([
          hFragment([
            h('span', {}, ['deeply nested'])
          ])
        ])
      ])

      patchDOM(oldVdom, newVdom, container)

      const span = container.querySelector('span')
      expect(span).toBeTruthy()
      expect(span?.textContent).toBe('deeply nested')
    })
  })

  describe('Edge cases', () => {
    it('handles empty children to empty children', () => {
      const oldVdom = h('div', {}, [])
      mountDom(oldVdom, container)
      const newVdom = h('div', {}, [])

      patchDOM(oldVdom, newVdom, container)

      expect(container.querySelector('div')).toBeTruthy()
      expect(container.querySelector('div')?.childNodes.length).toBe(0)
    })

    it('updates attributes and children simultaneously', () => {
      const oldVdom = h('div', { class: 'old-class' }, [
        h('span', {}, ['old text'])
      ])
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: 'new-class', id: 'updated' }, [
        h('span', {}, ['new text'])
      ])

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('new-class')).toBe(true)
      expect(el.classList.contains('old-class')).toBe(false)
      expect(el.id).toBe('updated')
      expect(el.querySelector('span')?.textContent).toBe('new text')
    })

    it('sets el reference on new VNode after patching', () => {
      const oldVdom = h('div', { id: 'source' })
      mountDom(oldVdom, container)
      const newVdom = h('div', { id: 'source' })

      patchDOM(oldVdom, newVdom, container)

      expect(newVdom.el).toBe(oldVdom.el)
      expect(newVdom.el).toBeInstanceOf(HTMLElement)
    })

    it('patches elements without props (undefined props)', () => {
      const oldVdom = h('div')
      mountDom(oldVdom, container)
      const newVdom = h('div', { class: 'added' })

      patchDOM(oldVdom, newVdom, container)

      const el = container.querySelector('div')!
      expect(el.classList.contains('added')).toBe(true)
    })

    it('handles element with key-based identity in large lists', () => {
      const items = Array.from({ length: 10 }, (_, i) =>
        h('li', { 'data-id': String(i + 1) }, [`Item ${i + 1}`])
      )
      const oldVdom = h('ul', {}, items)
      mountDom(oldVdom, container)

      const newItems = [
        h('li', { 'data-id': '2' }, ['Item 2']),
        h('li', { 'data-id': '3' }, ['Item 3']),
        h('li', { 'data-id': '4' }, ['Item 4']),
        h('li', { 'data-id': '5' }, ['Item 5']),
        h('li', { 'data-id': '6' }, ['Item 6']),
        h('li', { 'data-id': '7' }, ['Item 7']),
        h('li', { 'data-id': '8' }, ['Item 8']),
        h('li', { 'data-id': '9' }, ['Item 9']),
        h('li', { 'data-id': '10' }, ['Item 10']),
        h('li', { 'data-id': '11' }, ['Item 11'])
      ]
      const newVdom = h('ul', {}, newItems)

      patchDOM(oldVdom, newVdom, container)

      const resultItems = container.querySelectorAll('li')
      expect(resultItems.length).toBe(10)
      expect(resultItems[0]?.getAttribute('data-id')).toBe('2')
      expect(resultItems[8]?.getAttribute('data-id')).toBe('10')
      expect(resultItems[9]?.getAttribute('data-id')).toBe('11')
    })
  })

  describe('Error handling', () => {
    it('throws when old VNode has no DOM element', () => {
      const oldVdom = hString('never mounted')
      const newVdom = hString('new text')

      expect(() => patchDOM(oldVdom, newVdom, container)).toThrow('Old VNode has no DOM element attached')
    })

    it('throws when element VNode has no DOM element', () => {
      mountDom(hString('dummy'), container)
      const neverMounted = h('div', {}, [hString('orphan')])
      const newVdom = h('div', {}, [hString('new')])

      expect(() => patchDOM(neverMounted, newVdom, container)).toThrow('Old VNode has no DOM element attached')
    })
  })
})
