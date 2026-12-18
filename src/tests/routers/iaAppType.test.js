jest.mock('@env', () => ({env: {APP_TYPE: 'MANAGER'}}), {virtual: true})

const appType = require('../../appType')

describe('app-ia app type', () => {
  it('always resolves to the single IA app type', () => {
    expect(appType.app_type_options).toEqual(['IA'])
    expect(appType.app_type).toBe('IA')
    expect(appType.read_app_type()).toBe('IA')
    expect(appType.resolve_app_type_from_domain('https://manager.controleonline.com')).toBe('IA')
    expect(appType.resolve_app_type({APP_TYPE: 'ia'})).toBe('IA')
  })

  it('refuses switching to any other app type', () => {
    expect(appType.set_app_type('MANAGER')).toBe(false)
    expect(appType.set_app_type('ia')).toBe(true)
    expect(appType.is_allowed_app_type('POS')).toBe(false)
    expect(appType.is_admin_app_type()).toBe(false)
    expect(appType.is_admin_build).toBe(false)
  })
})
