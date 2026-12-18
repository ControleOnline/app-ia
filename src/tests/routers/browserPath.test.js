const {describe, expect, it} = global

const {
  getCurrentBrowserPath,
  normalizeInitialBrowserPath,
  publicNavigationPath,
} = require('../../routers/browserPath')

describe('browserPath (app-ia)', () => {
  it('reads path, query and hash from the browser location', () => {
    const currentWindow = {location: {pathname: '/users', search: '?page=2', hash: '#top'}}
    expect(getCurrentBrowserPath(currentWindow)).toBe('/users?page=2#top')
    expect(getCurrentBrowserPath({})).toBeNull()
    expect(getCurrentBrowserPath(undefined)).toBeNull()
  })

  it('never rewrites the initial URL because app-ia has no legacy paths', () => {
    const replaceState = jest.fn()
    const currentWindow = {location: {pathname: '/admin/flowcharts/1', search: '', hash: ''}, history: {replaceState}}
    expect(normalizeInitialBrowserPath(currentWindow)).toBe(false)
    expect(replaceState).not.toHaveBeenCalled()
  })

  it('drops the internal catalog refresh key from shareable paths', () => {
    expect(publicNavigationPath('/users?catalogResetKey=9&page=2#top')).toBe('/users?page=2#top')
    expect(publicNavigationPath('/users?catalogResetKey=9')).toBe('/users')
    expect(publicNavigationPath('/users')).toBe('/users')
  })
})
