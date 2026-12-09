import "server-only";
import { readEnv } from "@/lib/billing/config";
import { routeCountry, type SupplierId } from "@/lib/numbers/routing";
import type { NumberSupplier } from "@/lib/numbers/suppliers/contract";
import { DidhubSupplier } from "@/lib/numbers/suppliers/didhub";
import { MockNumberSupplier } from "@/lib/numbers/suppliers/mock";
import { ZernioSupplier } from "@/lib/numbers/suppliers/zernio";

export function supplierConfigured(id: SupplierId): boolean {
  if (id === "didhub") return Boolean(readEnv("DIDHUB_API_KEY"));
  return Boolean(readEnv("ZERNIO_API_KEY"));
}

export function supplierFor(country: string): NumberSupplier {
  const { supplierId } = routeCountry(country);
  if (!supplierConfigured(supplierId)) return new MockNumberSupplier(supplierId);
  if (supplierId === "didhub") return new DidhubSupplier();
  return new ZernioSupplier();
}
