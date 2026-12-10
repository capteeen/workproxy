// The SDK chooses the host from the key prefix. sk_live_ calls
// https://api.bachs.io and sk_sandbox_ calls https://sandbox-api.bachs.io.
// Do not pass BACHS_API_BASE_URL. A leftover sandbox host would send a live key
// to the wrong API.

export function bachsClientOptions(apiKey: string): { apiKey: string; logLevel: "warn" } {
  if (!apiKey.startsWith("sk_live_") && !apiKey.startsWith("sk_sandbox_")) {
    throw new Error("Bachs API key must start with sk_live_ or sk_sandbox_.");
  }
  return { apiKey, logLevel: "warn" };
}
