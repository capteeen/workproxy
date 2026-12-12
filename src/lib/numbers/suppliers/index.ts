import "server-only";
import { readEnv } from "@/lib/billing/config";
import { routeCountry, type SupplierId } from "@/lib/numbers/routing";
import { signalwireConfiguredInEnv } from "@/lib/numbers/signalwire-helpers";
import type { NumberSupplier } from "@/lib/numbers/suppliers/contract";
import { DidhubSupplier } from "@/lib/numbers/suppliers/didhub";
import { MockNumberSupplier } from "@/lib/numbers/suppliers/mock";
import { SignalWireSupplier } from "@/lib/numbers/suppliers/signalwire";
import { ZernioSupplier } from "@/lib/numbers/suppliers/zernio";

export function supplierConfigured(id: SupplierId): boolean {
  if (id === "signalwire") return signalwireConfiguredInEnv(process.env);
  if (id === "didhub") return Boolean(readEnv("DIDHUB_API_KEY"));
  return Boolean(readEnv("ZERNIO_API_KEY"));
}

export function supplierById(id: string): NumberSupplier {
  if (id === "signalwire") {
    return supplierConfigured("signalwire") ? new SignalWireSupplier() : new MockNumberSupplier("signalwire");
  }
  if (id === "didhub") {
    return supplierConfigured("didhub") ? new DidhubSupplier() : new MockNumberSupplier("didhub");
  }
  if (id === "zernio") {
    return supplierConfigured("zernio") ? new ZernioSupplier() : new MockNumberSupplier("zernio");
  }
  return new MockNumberSupplier("signalwire");
}

export function supplierFor(country: string): NumberSupplier {
  const { supplierId } = routeCountry(country);
  return supplierById(supplierId);
}
