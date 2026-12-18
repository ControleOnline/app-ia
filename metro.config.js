const path = require('path');
const fs = require('fs');
const { getDefaultConfig } = require('expo/metro-config');
const packageConfig = require('./package.json');

const projectRoot = __dirname;
require('./scripts/apply-local-app-domain-patch.cjs');
require('./scripts/generate-theme-contract.cjs');
require('./scripts/apply-theme-system-patch.cjs');
require('./scripts/apply-integrations-catalog-patch.cjs');
require('./scripts/apply-admin-bootstrap-patch.cjs');
const moduleRoot = process.env.APP_ENV === 'dev'
  ? packageConfig.moduleResolution.source
  : packageConfig.moduleResolution.published;
const config = getDefaultConfig(projectRoot);

const appNodeModules = path.resolve(projectRoot, 'node_modules');
const workspaceNodeModules = path.resolve(projectRoot, '..', 'node_modules');
const productionModules = process.env.APP_ENV !== 'dev';

config.useWatchman = false;

config.resolver.nodeModulesPaths = [
  appNodeModules,
  workspaceNodeModules,
];

config.resolver.disableHierarchicalLookup = productionModules;

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  '@appType': path.resolve(projectRoot, 'src', 'appType.js'),
  // Published UI packages still reference the previous native-payment scope.
  '@controleonline-rn/react-native-cielo-payment': path.resolve(appNodeModules, '@controleonline/react-native-cielo-payment'),
  '@controleonline-rn/react-native-infinitepay-payment': path.resolve(appNodeModules, '@controleonline/react-native-infinitepay-payment'),
  react: path.resolve(appNodeModules, 'react'),
  'react-native': path.resolve(appNodeModules, 'react-native'),
};

// app-ia (api-community#562) installs only ui-login, ui-users, ui-layout,
// ui-common, ui-default and ui-report (+ ui-people/ui-translate for stores).
// Imports of the absent modules below resolve to same-path stubs under
// src/compat/missing-modules; a missing stub fails the bundle on purpose.
const MISSING_MODULE_REGEX = /^@controleonline\/(ui-(?:crm|orders|manager|shop|logistic))\/(.+)$/;
const resolveMissingModule = moduleName => {
  const match = moduleName.match(MISSING_MODULE_REGEX);
  if (!match) return null;
  const base = path.join(projectRoot, 'src/compat/missing-modules', match[1], match[2]);
  const filePath = [base, `${base}.js`].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  if (!filePath) {
    throw new Error(`app-ia: ${moduleName} belongs to a module that is not installed; add a stub in src/compat/missing-modules.`);
  }
  return {type: 'sourceFile', filePath};
};

const resolveBeforeBridges = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const missing = resolveMissingModule(moduleName);
  if (missing) return missing;
  const original=require('./scripts/lib/theme-original-modules.cjs')[moduleName];
  if(original)return {type:'sourceFile',filePath:path.resolve(projectRoot,moduleRoot,...original)};
  const dependencyOrigin=/[\\/]node_modules[\\/]@controleonline[\\/]|[\\/]modules[\\/]controleonline[\\/]/.test(context.originModulePath);
  const matches=(name,file)=> moduleName===`@controleonline/${name}/${file.replace(/\.js$/,'')}` || moduleName===`@controleonline/${name}/${file}`
    || (dependencyOrigin && moduleName.startsWith('.') && path.resolve(path.dirname(context.originModulePath),moduleName).replace(/\.js$/,'').endsWith(`/${name}/${file.replace(/\.js$/,'')}`));
  const bridge=(file)=>({type:'sourceFile',filePath:path.join(projectRoot,'src',file)});
  if(matches('ui-layout','src/styles/colors.js'))return bridge('styles/ThemeColors.js');
  if(matches('ui-layout','src/styles/branding.js'))return bridge('styles/branding.js');
  if(matches('ui-common','src/react/components/DefaultProvider.web.configuration.js'))return bridge('styles/ThemeProviderConfiguration.web.js');
  if(matches('ui-common','src/react/components/DefaultProvider.native.configuration.js'))return bridge('styles/ThemeProviderConfiguration.native.js');
  if(moduleName==='@controleonline/ui-common/src/utils/storedSessionToken')return bridge('session/scopedStoredSessionToken.js');
  if(matches('ui-login','src/store/modules/auth/mutations.js'))return bridge('session/scopedAuthMutations.js');
  if(matches('ui-login','src/store/modules/auth/actions.js'))return bridge('session/scopedAuthActions.js');
  if(moduleName==='@controleonline/ui-common/src/api/fetch')return bridge('session/ScopedApiFetch.js');
  // Legacy host path still present in some published UI packages during migration to ui-layout.
  if (moduleName === '@controleonline/../../src/styles/colors')
    return {type: 'sourceFile', filePath: path.join(projectRoot, 'src/styles/ThemeColors.js')};
  if (moduleName === '@controleonline/../../src/styles/branding')
    return {type: 'sourceFile', filePath: path.join(projectRoot, 'src/styles/branding.js')};
  // app-ia is a single app type: no application switcher.
  if (moduleName === '@controleonline/ui-common/src/react/components/AppTypeSwitcher')
    return bridge('compat/NoAppTypeSwitcher.js');
  return resolveBeforeBridges ? resolveBeforeBridges(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};
// tslib "import" condition resolves to tslib/modules/index.js, which destructures
// `tslib.default` and crashes the web bundle on boot (app-community#1904).
// Use the package's own pure-ESM build instead.
const resolveBeforeTslib = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolved = resolveBeforeTslib ? resolveBeforeTslib(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
  if (moduleName === 'tslib' && resolved && resolved.type === 'sourceFile') {
    const esm = path.join(path.dirname(resolved.filePath).replace(/[\\/]modules$/, ''), 'tslib.es6.js');
    if (fs.existsSync(esm)) return {type: 'sourceFile', filePath: esm};
  }
  return resolved;
};
module.exports = config;
