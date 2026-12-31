const expoPreset = require('jest-expo/jest-preset')

/** @type {import('jest').Config} */
module.exports = {
  ...expoPreset,
  setupFiles: [
    '<rootDir>/jest.globals.cjs',
    require.resolve('@react-native/jest-preset/jest/setup.js'),
    require.resolve('jest-expo/src/preset/setup.js'),
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    ...(expoPreset.moduleNameMapper ?? {}),
    '^@/(.*)$': '<rootDir>/src/$1',
  },
}