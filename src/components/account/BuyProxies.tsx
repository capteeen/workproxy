"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowLeft, ArrowRight, FileText, Globe, GraduationCap, Monitor, Phone, Plus, Server, Sparkles } from "lucide-react";
import { countryName, firstName, flagEmoji, formatMoney } from "@/lib/geo";
import type { PriceOfferView } from "@/lib/shop/compare-at";
import { PriceOffer } from "@/components/shop/PriceOffer";
import type { CatalogueResponse, Quote, ServiceOptions } from "@/lib/proxies/types";
import styles from "./account.module.css";

type Draft = {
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

const OFFERING_GROUPS = [
  {
    label: "Proxies & Numbers",
    items: [
      { href: "/proxies", title: "Proxies", subtitle: "Your own IP abroad", icon: Globe, fresh: true, current: true },
      { href: "/numbers", title: "Virtual numbers", subtitle: "Foreign SMS & OTPs", icon: Phone, fresh: true, current: false },
      { href: "/rdp", title: "RDP servers", subtitle: "Remote Windows desktops", icon: Monitor, fresh: false, current: false },
    ],
  },
  {
    label: "CV Making & Onboarding",
    items: [
      { href: "/cv", title: "Tailor your CV", subtitle: "₦5,000 · +3 free CV credits", icon: FileText, fresh: true, current: false },
      { href: "/services", title: "Onboarding", subtitle: "Assessments and setup", icon: Sparkles, fresh: false, current: false },
      { href: "/academy", title: "AI Master Class", subtitle: "Class 01 is free", icon: GraduationCap, fresh: false, current: false },
    ],
  },
];

export default function BuyProxies({
  name,
  email,
  academyOffer = null,
}: {
  name: string | null;
  email: string | null;
  academyOffer?: PriceOfferView | null;
}) {
  const { status } = useSession();
  const [catalogue, setCatalogue] = useState<CatalogueResponse | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [options, setOptions] = useState<ServiceOptions | null>(null);
  const [draft, setDraft] = useState<Draft>({ quantity: 1, traffic: 1 });
  const [query, setQuery] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const service = catalogue?.services.find((item) => item.id === serviceId) ?? null;

  useEffect(() => {
    fetch("/api/proxies/catalogue").then((response) => response.json()).then(setCatalogue).catch(() => setError("The catalogue could not be loaded."));
  }, []);

  useEffect(() => {
    if (!serviceId) return;
    let active = true;
    fetch("/api/proxies/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId, planId: draft.planId }),
    }).then((response) => response.json()).then((data: ServiceOptions) => {
      if (!active) return;
      setOptions(data);
      setQuote(null);
      setDraft((current) => ({
        ...current,
        planId: current.planId ?? service?.plans[0]?.id,
        packageId: current.packageId ?? data.packages[0]?.id,
        periodMonths: current.periodMonths ?? data.periods[0],
        quantity: current.quantity ?? 1,
        traffic: current.traffic ?? 1,
      }));
    }).catch(() => {
      if (active) setError("Options could not be loaded.");
    });
    return () => { active = false; };
  }, [serviceId, draft.planId, service?.plans]);

  const ready = Boolean(service && options && (
    options.trafficOnly
      ? draft.traffic
      : options.packages.length
        ? draft.packageId
        : draft.country || options.countries.length === 0
  ) && (options.countries.length === 0 || draft.country));

  useEffect(() => {
    if (!service || !ready) return;
    const handle = setTimeout(() => {
      fetch("/api/proxies/price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId: service.id, ...draft }),
      }).then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          setQuote(null);
          setError(data.error ?? "Price unavailable.");
          return;
        }
        setError("");
        setQuote(data);
      }).catch(() => setError("Price unavailable."));
    }, 350);
    return () => clearTimeout(handle);
  }, [service, draft, ready]);

  const countries = useMemo(() => {
    const list = options?.countries ?? [];
    const needle = query.trim().toLowerCase();
    return list.filter((code) => !needle || countryName(code).toLowerCase().includes(needle) || code.toLowerCase().includes(needle));
  }, [options, query]);

  const cities = (options?.cities[draft.country ?? ""] ?? []).filter((city) => !draft.region || !city.region || city.region === draft.region);

  const pay = async (method: "wallet" | "card") => {
    if (!quote || !service) return;
    setPaying(true);
    setError("");
    const response = await fetch("/api/proxies/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, expectedAmount: quote.sellAmount, draft: { serviceId: service.id, ...draft } }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Checkout failed.");
      setPaying(false);
      return;
    }
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
      return;
    }
    window.location.href = "/proxies/mine";
  };

  return (
    <div id="proxy-dashboard">
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.hey}>Hey, {firstName(name, email)}</h1>
          <p className={styles.pageSub}>What do you need today?</p>
        </div>
        <div className={styles.pageActions}>
          <Link href="/proxies/mine" className={styles.ghost}><Server size={15} /> My proxies</Link>
          <Link href="/dashboard/wallet" className={styles.orange}><Plus size={15} /> Top up wallet</Link>
        </div>
      </div>

      <div className={styles.offeringGroups}>
        {OFFERING_GROUPS.map((group) => (
          <section key={group.label} className={styles.offeringGroup}>
            <div className={styles.offeringGroupTitle}>
              <h3>{group.label}</h3>
              <span>{group.items.length} services</span>
            </div>
            <div className={styles.offeringCards}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const head = (
                  <div className={styles.serviceTop}>
                    <span className={styles.serviceIcon}><Icon size={16} /></span>
                    {item.current
                      ? <span className={`${styles.tag} ${styles.tagActive}`}>Active</span>
                      : item.fresh && <span className={styles.tag}>New</span>}
                  </div>
                );
                if (!item.current) {
                  return (
                    <Link key={item.href} href={item.href} className={styles.service}>
                      {head}
                      <b>{item.title}</b>
                      <span className={styles.serviceSub}>{item.subtitle}</span>
                      {item.href === "/academy" && academyOffer && (
                        <PriceOffer offer={academyOffer} size="sm" />
                      )}
                    </Link>
                  );
                }
                return (
                  <button key={item.href} type="button" className={`${styles.service} ${styles.serviceOn}`} onClick={() => setServiceId(null)}>
                    {head}
                    <b>{item.title}</b>
                    <span className={styles.serviceSub}>{item.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {catalogue?.notice && <p className={styles.note} style={{ marginTop: 16 }}>{catalogue.notice}</p>}

      {!service && (
        <section className={`${styles.panel} ${styles.sectionCard}`} id="proxy-types">
          <div className={styles.panelHead}>
            <h2>Choose a proxy type</h2>
            {catalogue && <span className={styles.count}>{catalogue.services.length} types</span>}
          </div>
          <div className={styles.serviceGrid}>
            {(catalogue?.services ?? []).map((item) => (
              <button key={item.id} type="button" className={styles.service} onClick={() => { setServiceId(item.id); setDraft({ quantity: 1, traffic: 1, planId: item.plans[0]?.id }); setQuery(""); }}>
                <b>{item.label}</b>
                <span className={styles.serviceSub}>{item.subtitle}</span>
                <span className={styles.serviceArrow}>Configure <ArrowRight size={13} /></span>
              </button>
            ))}
            {!catalogue && Array.from({ length: 4 }, (_, index) => <div key={index} className={styles.skeleton} aria-hidden />)}
          </div>
        </section>
      )}

      {service && options && (
        <section id="proxy-country" className={`${styles.panel} ${styles.sectionCard}`}>
          <button type="button" className={styles.back} onClick={() => setServiceId(null)}><ArrowLeft size={14} /> All proxy types</button>
          <h2 className={styles.typeTitle}>{service.label}</h2>
          <p style={{ color: "#78716c" }}>{service.subtitle}</p>
          <p style={{ maxWidth: 560, marginTop: 8 }}>{service.blurb}</p>
          {options.countries.length > 0 && (
            <>
              <div className={styles.where}>Where should it be? <span>{options.countries.length} countries</span></div>
              <input className={styles.search} placeholder="Search a country" value={query} onChange={(event) => setQuery(event.target.value)} />
              <div>
                {countries.map((code) => (
                  <label key={code} className={styles.country}>
                    <input type="radio" name="country" checked={draft.country === code} onChange={() => setDraft({ ...draft, country: code, region: undefined, city: undefined, ispId: undefined })} />
                    <span className={styles.flag}>{flagEmoji(code)}</span>
                    <span>{countryName(code)}</span>
                  </label>
                ))}
              </div>
            </>
          )}
          {(draft.country || options.countries.length === 0) && (
            <>
              <div className={styles.options}>
                {service.plans.length > 0 && (
                  <label>Plan
                    <select value={draft.planId ?? ""} onChange={(event) => setDraft({ ...draft, planId: event.target.value })}>
                      {service.plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.label}</option>)}
                    </select>
                  </label>
                )}
                {options.packages.length > 0 && (
                  <label>Package
                    <select value={draft.packageId ?? ""} onChange={(event) => setDraft({ ...draft, packageId: event.target.value })}>
                      {options.packages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                )}
                {!options.trafficOnly && options.packages.length === 0 && (
                  <label>Quantity
                    <input type="number" min={1} max={100} value={draft.quantity ?? 1} onChange={(event) => setDraft({ ...draft, quantity: Number(event.target.value) })} />
                  </label>
                )}
                {options.periods.length > 0 && (
                  <label>Period
                    <select value={draft.periodMonths ?? options.periods[0]} onChange={(event) => setDraft({ ...draft, periodMonths: Number(event.target.value) })}>
                      {options.periods.map((month) => <option key={month} value={month}>{month} month{month === 1 ? "" : "s"}</option>)}
                    </select>
                  </label>
                )}
                {options.trafficOnly && (
                  <label>Bandwidth (GB)
                    <input type="number" min={1} max={1000} value={draft.traffic ?? 1} onChange={(event) => setDraft({ ...draft, traffic: Number(event.target.value) })} />
                  </label>
                )}
                {(options.regions[draft.country ?? ""] ?? []).length > 0 && (
                  <label>Region
                    <select value={draft.region ?? ""} onChange={(event) => setDraft({ ...draft, region: event.target.value || undefined, city: undefined })}>
                      <option value="">Any</option>
                      {options.regions[draft.country ?? ""].map((region) => <option key={region.id} value={region.id}>{region.label}</option>)}
                    </select>
                  </label>
                )}
                {cities.length > 0 && (
                  <label>City
                    <select value={draft.city ?? ""} onChange={(event) => setDraft({ ...draft, city: event.target.value || undefined })}>
                      <option value="">Any</option>
                      {cities.map((city) => <option key={city.id} value={city.id}>{city.label}</option>)}
                    </select>
                  </label>
                )}
                {(options.isps[draft.country ?? ""] ?? []).length > 0 && (
                  <label>Network
                    <select value={draft.ispId ?? ""} onChange={(event) => setDraft({ ...draft, ispId: event.target.value || undefined })}>
                      <option value="">Any</option>
                      {options.isps[draft.country ?? ""].map((isp) => <option key={isp.id} value={isp.id}>{isp.label}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <div className={styles.priceRow} id="proxy-checkout">
                <div>
                  <div style={{ color: "#a8a29e", fontSize: 13 }}>{quote?.sample ? "Sample price" : "Price"}</div>
                  <strong>{quote ? formatMoney(quote.sellAmount, quote.currency) : "…"}</strong>
                  {quote?.notice && <p style={{ color: "#78716c", fontSize: 13, maxWidth: 360 }}>{quote.notice}</p>}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {status !== "authenticated" ? (
                    <Link href="/auth/login" className={styles.orange}>Sign in to pay</Link>
                  ) : (
                    <>
                      <button type="button" className={styles.orange} disabled={!quote || paying || catalogue?.purchasesOpen === false} onClick={() => pay("wallet")}>
                        {paying ? "Paying…" : "Pay from wallet"}
                      </button>
                      {catalogue?.paymentConfigured && (
                        <button type="button" className={styles.ghost} disabled={!quote || paying} onClick={() => pay("card")}>Pay with card</button>
                      )}
                    </>
                  )}
                </div>
              </div>
              {error && <p className={styles.error}>{error} {error.toLowerCase().includes("wallet") && <Link href="/dashboard/wallet"> Fund wallet</Link>}</p>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
