import { fail } from "./auth";
import { isDemoModeEnabled } from "./env";

/**
 * Blocks simulated fintech, bureau, Account Aggregator, and demo SSOSP routes
 * whenever CHC_ENABLE_DEMO_MODE is not explicitly "true".
 */
export function requireDemoModeOrBlock() {
  if (!isDemoModeEnabled()) {
    return fail(
      "Simulated financial, bureau, and demo authentication endpoints are disabled in this environment.",
      403,
      "DEMO_FEATURE_DISABLED"
    );
  }
  return null;
}
