export type Plan = { id: string; label: string };

export type ServiceCard = {
  id: string;
  label: string;
  subtitle: string;
  blurb: string;
  plans: Plan[];
  trafficOnly: boolean;
};

export type LocationOption = { id: string; label: string; region?: string; isps?: string[] };
export type IspOption = { id: string; label: string };

export type ServiceOptions = {
  serviceId: string;
  source: "live" | "cache" | "sample";
  countries: string[];
  regions: Record<string, LocationOption[]>;
  cities: Record<string, LocationOption[]>;
  isps: Record<string, IspOption[]>;
  periods: number[];
  packages: { id: string; name: string }[];
  trafficOnly: boolean;
};

export type OrderDraft = {
  serviceId: string;
  planId?: string;
  packageId?: string;
  quantity?: number;
  country?: string;
  region?: string;
  city?: string;
  ispId?: string;
  periodMonths?: number;
  traffic?: number;
};

export type Quote = {
  sellAmount: string;
  currency: string;
  supplierCurrency: string;
  sample: boolean;
  documentedSample: boolean;
  notice: string | null;
};

export type CatalogueResponse = {
  source: "live" | "cache" | "sample";
  supplierConfigured: boolean;
  paymentConfigured: boolean;
  testCheckout: boolean;
  purchasesOpen: boolean;
  currency: string;
  notice: string | null;
  services: ServiceCard[];
};

export type ProxyCard = {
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
  expiresAt: string | null;
  maintenanceStartsAt: string | null;
  maintenanceEndsAt: string | null;
  sample: boolean;
  serviceId: string;
  serviceLabel: string;
  planLabel: string | null;
  orderId: string;
  orderStatus: string;
};

export type WalletTxnView = {
  id: string;
  kind: string;
  direction: string;
  product: string;
  amount: string;
  currency: string;
  description: string;
  status: string;
  testMode: boolean;
  createdAt: string;
};
