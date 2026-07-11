import { expect, describe, it } from 'vitest'
import { isNotEmptyString, isNotBlankOrEmptyString } from '../strings'

describe('isNotEmptyString', () => {
  it('returns false for an empty string', () => {
    expect(isNotEmptyString('')).toBe(false)
  })

  it('returns true for a non-empty string', () => {
    expect(isNotEmptyString('hello')).toBe(true)
  })

  it('returns true for a string with only spaces', () => {
    expect(isNotEmptyString('   ')).toBe(true)
  })

  it('returns true for a string with a special character', () => {
    expect(isNotEmptyString('\n')).toBe(true)
  })
})

describe('isNotBlankOrEmptyString', () => {
  it('returns false for an empty string', () => {
    expect(isNotBlankOrEmptyString('')).toBe(false)
  })

  it('returns false for a string with only spaces', () => {
    expect(isNotBlankOrEmptyString('   ')).toBe(false)
  })

  it('returns false for a string with only whitespace characters', () => {
    expect(isNotBlankOrEmptyString('\n\t ')).toBe(false)
  })

  it('returns true for a string with no spaces', () => {
    expect(isNotBlankOrEmptyString('hello')).toBe(true)
  })

  it('returns true for a string with leading and trailing spaces', () => {
    expect(isNotBlankOrEmptyString('  hello  ')).toBe(true)
  })

  it('returns true for a string with spaces in the middle', () => {
    expect(isNotBlankOrEmptyString('hello world')).toBe(true)
  })
})
