import { defineConfig, devices } from '@playwright/test';

const BRAVE_PATH = "C:/Users/Sa'adAlly/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe";

export default defineConfig({
  testDir: './tests',
  outputDir: '.tmp/test-results',
  use: {
    launchOptions: {
      executablePath: BRAVE_PATH,
      headless: true,
      args: ['--no-sandbox'],
    },
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'brave',
      use: {
        launchOptions: {
          executablePath: BRAVE_PATH,
          headless: true,
          args: ['--no-sandbox'],
        },
      },
    },
  ],
});
