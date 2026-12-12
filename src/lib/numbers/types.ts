export type CustomerNumber = {
  id: string;
  country: string;
  countryName: string;
  flag: string;
  planLabel: string;
  months: number;
  amount: string;
  currency: string;
  e164: string | null;
  status: "ACTIVE" | "PENDING_SETUP" | "EXPIRED";
  paymentStatus: "PAID" | "NOT_CHARGED" | "UNPAID";
  demo: boolean;
  expiresAt: string | null;
  createdAt: string;
};

export type ShopCountry = {
  code: string;
  name: string;
  flag: string;
  live: boolean;
};

export type ShopPlan = {
  id: string;
  months: number;
  label: string;
  amount: string;
  currency: string;
  durationText: string;
  features: string[];
};
