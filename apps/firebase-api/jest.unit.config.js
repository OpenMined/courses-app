// Unit tests for the functions code (src/**/*.spec.ts). They mock Firebase
// and need no emulators, unlike the rules tests in tests/, which the default
// jest.config.js runs with the emulator setup.
//
// Run from the repo root:
//   yarn jest --config apps/firebase-api/jest.unit.config.js
module.exports = {
  displayName: 'firebase-api-unit',
  rootDir: '../..',
  testMatch: ['<rootDir>/apps/firebase-api/src/**/*.spec.ts'],
  transform: { '^.+\\.[tj]s$': 'ts-jest' },
  globals: {
    'ts-jest': {
      tsConfig: '<rootDir>/apps/firebase-api/tsconfig.spec.json',
      isolatedModules: true,
    },
  },
  testEnvironment: 'node',
  moduleFileExtensions: ['ts', 'js', 'json'],
};
