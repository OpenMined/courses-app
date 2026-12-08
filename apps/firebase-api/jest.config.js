module.exports = {
  displayName: 'firebase-api',
  preset: '../../jest.preset.js',
  globals: {
    'ts-jest': {
      tsConfig: '<rootDir>/tsconfig.spec.json',
    },
  },
  transform: {
    '^.+\\.[tj]s$': 'ts-jest',
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/firebase-api',
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  // Rules tests only (they need the emulators). Unit tests in src/ run with
  // jest.unit.config.js.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/src/'],
  maxWorkers: 1,
};
