export const isNotEmptyString = (str: string): boolean => str !== ''

export const isNotBlankOrEmptyString = (str: string): boolean => 
  isNotEmptyString(str.trim())
