import "server-only";
import { flagEmoji, countryName } from "@/lib/geo";
import { offeredCountryCodes, routeCountry } from "@/lib/numbers/routing";
import { supplierConfigured } from "@/lib/numbers/suppliers";
import type { ShopCountry } from "@/lib/numbers/types";

export function shopCountries(): ShopCountry[] {
  const countries: ShopCountry[] = [];
  for (const code of offeredCountryCodes()) {
    try {
      const route = routeCountry(code);
      countries.push({
        code,
        name: countryName(code),
        flag: flagEmoji(code),
        live: supplierConfigured(route.supplierId),
      });
    } catch {
      // Skip a country whose supplier setting is not one we know.
    }
  }
  return countries;
}
