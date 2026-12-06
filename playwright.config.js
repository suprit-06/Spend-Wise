import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir:'./browser-tests', timeout:30000, workers:1, use:{baseURL:'http://127.0.0.1:4176', headless:true, launchOptions:{executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'}}, webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4176 --strictPort',url:'http://127.0.0.1:4176',timeout:30000} });

