import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const localCachedShell = process.env.LOCALAPPDATA
  ? path.join(
      process.env.LOCALAPPDATA,
      "ms-playwright",
      "chromium_headless_shell-1200",
      "chrome-headless-shell-win64",
      "chrome-headless-shell.exe"
    )
  : "";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  use: {
    baseURL: "http://127.0.0.1:3019",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(localCachedShell && fs.existsSync(localCachedShell)
          ? { launchOptions: { executablePath: localCachedShell } }
          : { channel: "chrome" }),
      },
    },
  ],
  webServer: {
    command: "npx prisma migrate deploy && npm run start -- -p 3019",
    url: "http://127.0.0.1:3019",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ||
        "postgresql://postgres:postgres@127.0.0.1:5432/chc_ci",
      DIRECT_URL:
        process.env.DIRECT_URL ||
        "postgresql://postgres:postgres@127.0.0.1:5432/chc_ci",
      NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3019",
      AUTH_SECRET:
        process.env.AUTH_SECRET ||
        "test_auth_secret_0123456789abcdef0123456789abcdef",
      MFA_ENCRYPTION_KEY:
        process.env.MFA_ENCRYPTION_KEY ||
        "test_mfa_key_0123456789abcdef0123456789abcdef0123",
      OTP_HASH_SECRET:
        process.env.OTP_HASH_SECRET ||
        "test_otp_hmac_secret_0123456789abcdef0123456789abcdef",
      ADMIN_SETUP_TOKEN:
        process.env.ADMIN_SETUP_TOKEN ||
        "e2e_setup_token_0123456789abcdef0123456789",
      CHC_ENABLE_DEMO_MODE: "false",
      CHC_TEST_EMAIL_ADAPTER: "true",
    },
  },
});
