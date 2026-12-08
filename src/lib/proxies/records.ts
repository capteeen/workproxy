import type { Prisma } from "@prisma/client";
import type { ProxyCard } from "@/lib/proxies/types";

function text(value: unknown): string | null {
  return typeof value === "string" && value && !value.startsWith("<") ? value : null;
}

function port(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}

function when(value: unknown): Date | null {
  if (typeof value !== "string" || value.startsWith("<")) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function qty(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && value && !value.startsWith("<")) return value;
  return null;
}

export type SupplierProxy = {
  id?: unknown;
  status?: unknown;
  networkType?: unknown;
  countryCode?: unknown;
  proxyType?: unknown;
  authentication?: { whitelistedIps?: unknown; username?: unknown; password?: unknown };
  connection?: {
    publicIp?: unknown;
    connectIp?: unknown;
    ipVersion?: unknown;
    httpPort?: unknown;
    httpsPort?: unknown;
    socks5Port?: unknown;
  };
  createdAt?: unknown;
  expiresAt?: unknown;
  metadata?: { ispName?: unknown };
  autoExtendEnabled?: unknown;
  bandwidth?: { total?: unknown; used?: unknown } | unknown;
};

export function proxyWrite(orderId: string, raw: SupplierProxy, sample = false): Prisma.ProxyInstanceUncheckedCreateInput | null {
  if (raw.id === undefined || raw.id === null) return null;
  const bandwidth = raw.bandwidth && typeof raw.bandwidth === "object" ? raw.bandwidth as { total?: unknown; used?: unknown } : null;
  return {
    orderId,
    supplierProxyId: String(raw.id),
    status: text(raw.status) ?? "PENDING",
    networkType: text(raw.networkType),
    proxyType: text(raw.proxyType),
    countryCode: text(raw.countryCode),
    publicIp: text(raw.connection?.publicIp),
    connectIp: text(raw.connection?.connectIp),
    ipVersion: text(raw.connection?.ipVersion),
    httpPort: port(raw.connection?.httpPort),
    httpsPort: port(raw.connection?.httpsPort),
    socks5Port: port(raw.connection?.socks5Port),
    username: text(raw.authentication?.username),
    password: text(raw.authentication?.password),
    whitelistedIps: Array.isArray(raw.authentication?.whitelistedIps)
      ? raw.authentication.whitelistedIps.filter((item): item is string => typeof item === "string")
      : [],
    ispName: text(raw.metadata?.ispName),
    bandwidthTotal: bandwidth ? qty(bandwidth.total) : null,
    bandwidthUsed: bandwidth ? qty(bandwidth.used) : null,
    autoExtendEnabled: typeof raw.autoExtendEnabled === "boolean" ? raw.autoExtendEnabled : null,
    expiresAt: when(raw.expiresAt),
    supplierCreatedAt: when(raw.createdAt),
    sample,
    raw: raw as Prisma.InputJsonValue,
    updatedAt: new Date(),
  };
}

const PENDING = new Set(["PENDING", "INITIATING"]);

export function orderStatusFromProxies(statuses: string[]): "FULFILLED" | "PENDING_PROXIES" {
  if (statuses.length === 0 || statuses.some((status) => PENDING.has(status))) return "PENDING_PROXIES";
  return "FULFILLED";
}

export function toProxyCard(row: {
  id: string;
  status: string;
  networkType: string | null;
  proxyType: string | null;
  countryCode: string | null;
  publicIp: string | null;
  connectIp: string | null;
  ipVersion: string | null;
  httpPort: number | null;
  httpsPort: number | null;
  socks5Port: number | null;
  username: string | null;
  password: string | null;
  whitelistedIps: string[];
  ispName: string | null;
  bandwidthTotal: string | null;
  bandwidthUsed: string | null;
  autoExtendEnabled: boolean | null;
  expiresAt: Date | null;
  maintenanceStartsAt: Date | null;
  maintenanceEndsAt: Date | null;
  sample: boolean;
  order: { id: string; serviceId: string; serviceLabel: string; planLabel: string | null; status: string };
}): ProxyCard {
  return {
    id: row.id,
    status: row.status,
    networkType: row.networkType,
    proxyType: row.proxyType,
    countryCode: row.countryCode,
    publicIp: row.publicIp,
    connectIp: row.connectIp,
    ipVersion: row.ipVersion,
    httpPort: row.httpPort,
    httpsPort: row.httpsPort,
    socks5Port: row.socks5Port,
    username: row.username,
    password: row.password,
    whitelistedIps: row.whitelistedIps,
    ispName: row.ispName,
    bandwidthTotal: row.bandwidthTotal,
    bandwidthUsed: row.bandwidthUsed,
    autoExtendEnabled: row.autoExtendEnabled,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    maintenanceStartsAt: row.maintenanceStartsAt?.toISOString() ?? null,
    maintenanceEndsAt: row.maintenanceEndsAt?.toISOString() ?? null,
    sample: row.sample,
    serviceId: row.order.serviceId,
    serviceLabel: row.order.serviceLabel,
    planLabel: row.order.planLabel,
    orderId: row.order.id,
    orderStatus: row.order.status,
  };
}
