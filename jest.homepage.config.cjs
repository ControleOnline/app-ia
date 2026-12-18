const base = require('./jest.waiter.config.cjs');
module.exports = {...base, roots: ['<rootDir>/src/tests/homepage'],
  moduleNameMapper: {
    '^@controleonline/../../src/styles/colors$': '<rootDir>/node_modules/@controleonline/ui-layout/src/styles/colors.js',
    ...(process.env.CONTROLEONLINE_HOME_MODULES_ROOT ? {
    '^@controleonline/(ui-common|ui-layout)/(.*)$': `${process.env.CONTROLEONLINE_HOME_MODULES_ROOT}/$1/$2`,
  } : {}), ...base.moduleNameMapper},
  moduleFileExtensions: ['web.js', 'js', 'json', 'node'],
  testMatch: ['**/*.test.js'],
};
