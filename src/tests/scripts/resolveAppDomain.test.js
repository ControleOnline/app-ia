const fs = require('fs');
const path = require('path');

const {
  APP_DOMAIN_NAMESPACES,
  resolveAppDomain,
} = require('../../../scripts/resolve-app-domain.cjs');

describe('resolveAppDomain', () => {
  it('uses direct app namespaces for production domains', () => {
    expect(resolveAppDomain('CRM', 'master')).toBe('https://crm.controleonline.com');
    expect(resolveAppDomain('pos', 'master')).toBe('https://pos.controleonline.com');
    expect(resolveAppDomain('CHECKOUT', 'master')).toBe('https://checkout.controleonline.com');
  });

  it('keeps non-production domains tied to the selected environment', () => {
    expect(resolveAppDomain('CRM', 'dev')).toBe('https://d.controleonline.com');
    expect(resolveAppDomain('POS', 'staging')).toBe('https://staging.controleonline.com');
  });

  it('has an explicit namespace for every native build app type', () => {
    expect(Object.keys(APP_DOMAIN_NAMESPACES).sort()).toEqual([
      'ADMIN',
      'CHECKOUT',
      'CRM',
      'DELIVERY',
      'MANAGER',
      'MENU',
      'POS',
      'PPC',
      'SERVICE',
      'SHOP',
    ]);
  });

  it('rejects unknown app types instead of producing a package namespace', () => {
    expect(() => resolveAppDomain('com.controleonline.pos', 'master')).toThrow(
      'Unknown APP_TYPE',
    );
  });

  it('publishes one app-ia web product per environment from repository variables', () => {
    const workflowPath = path.resolve(__dirname, '../../../.github/workflows/deploy.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');

    // app-ia has a single APP_TYPE (IA); the workflow only publishes the domain.
    expect(workflow).toContain('\\"ftp_product\\":\\"ia\\",\\"app_domain\\":\\"$DOMAIN\\"');
    expect(workflow).not.toMatch(/WEB_MATRIX=.*"app_type":/);
    expect(workflow).toContain('domain: ${{ matrix.app_domain }}');
    expect(workflow).toContain('manager_app: ${{ needs.configure.outputs.manager_domain }}');
  });

  it('routes every environment to the api-ia endpoints configured by DevOps', () => {
    const workflowPath = path.resolve(__dirname, '../../../.github/workflows/deploy.yml');
    const workflow = fs.readFileSync(workflowPath, 'utf8');

    for (const env of ['DEV', 'STAGING', 'PROD']) {
      expect(workflow).toContain(`IA_${env}_API_ENTRYPOINT: \${{ vars.IA_${env}_API_ENTRYPOINT }}`);
      expect(workflow).toContain(`IA_${env}_SOCKET: \${{ vars.IA_${env}_SOCKET }}`);
    }
    // No app-community backend is hardcoded any more.
    expect(workflow).not.toContain('API=https://d.controleonline.com');
    expect(workflow).not.toContain('API=https://api.controleonline.com');
  });
});
