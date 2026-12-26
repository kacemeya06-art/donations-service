module.exports = {
  testEnvironment: 'node',
  collectCoverageFrom: ['src/**/*.js', '!src/models/init.js'],
  coverageThreshold: { global: { lines: 70 } },
};