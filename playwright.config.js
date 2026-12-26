const { defineConfig, devices } = require('@playwright/test');
const PORT = 8174;
module.exports = defineConfig({
  testDir: 'tests', timeout: 30000, fullyParallel: true, reporter: [['list']],
  use: { ...devices['iPhone 13'], browserName: 'chromium', baseURL: `http://localhost:${PORT}/RZ_Setup/`, serviceWorkers: 'allow',
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {} },
  webServer: { command: `python3 tests/serve.py ${PORT}`, url: `http://localhost:${PORT}/RZ_Setup/index.html`, reuseExistingServer: false },
});
