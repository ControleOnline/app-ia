module.exports = {
  moduleNameMapper: {
    // app-ia ships without these packages; mirror the Metro redirect in metro.config.js.
    '^@controleonline/(ui-(?:crm|orders|manager|shop|logistic))/(.*)$': '<rootDir>/src/compat/missing-modules/$1/$2',
    '^@controleonline/ui-common/src/react/components/AppTypeSwitcher$': '<rootDir>/src/compat/NoAppTypeSwitcher.js',
    '\\.(gif|jpe?g|png|svg|webp|ttf|woff2?)$': '<rootDir>/src/tests/jest/fileMock.cjs',
  },
  testPathIgnorePatterns: ['/node_modules/', '/src/tests/browser/'],
};
