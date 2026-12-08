import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { supplierConfigured } from "@/lib/billing/config";
import { toProxyCard } from "@/lib/proxies/records";
import { refreshProxyRecord } from "@/lib/proxies/fulfilment";
import {
  authOptions,
  changeAuth,
  changeProtocol,
  protocolOptions,
  rotateIp,
  setAutoExtend,
  whitelistIps,
} from "@/lib/proxies/supplier";

export const dynamic = "force-dynamic";

const cardInclude = { order: { select: { id: true, serviceId: true, serviceLabel: true, planLabel: true, status: true } } } as const;

async function owned(userId: string, id: string) {
  const row = await prisma.proxyInstance.findFirst({ where: { id, order: { userId } }, include: cardInclude });
  if (!row) throw new HttpError(404, "That proxy was not found on your account.");
  return row;
}

function ipsOf(value: unknown): string[] {
  const raw = Array.isArray(value) ? value.join(",") : typeof value === "string" ? value : "";
  const ips = raw.split(/[\s,]+/).map((item) => item.trim()).filter(Boolean);
  if (ips.length > 20) throw new HttpError(400, "Too many addresses.");
  for (const ip of ips) {
    const v4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split(".").every((part) => Number(part) <= 255);
    const v6 = ip.includes(":") && /^[0-9a-fA-F:]+$/.test(ip);
    if (!v4 && !v6) throw new HttpError(400, `${ip} is not an IP address.`);
  }
  return ips;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const row = await owned(user.id, id);
    if (row.sample || !supplierConfigured()) {
      return NextResponse.json({
        protocols: { current: row.proxyType, available: ["HTTP", "HTTPS", "SOCKS5"] },
        authentication: { current: row.whitelistedIps.length ? "IP_WHITELIST" : "USERNAME_PASSWORD", available: ["USERNAME_PASSWORD", "IP_WHITELIST"] },
        canRotate: row.order.serviceId === "dedicated-mobile",
        sample: true,
      });
    }
    const [protocols, authentication] = await Promise.all([
      protocolOptions(row.supplierProxyId).catch(() => ({ current: row.proxyType, available: [] as string[] })),
      authOptions(row.supplierProxyId).catch(() => ({ current: null, available: [] as string[] })),
    ]);
    return NextResponse.json({
      protocols,
      authentication,
      canRotate: row.order.serviceId === "dedicated-mobile",
      sample: false,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const row = await owned(user.id, id);
    const body = await request.json() as { action?: string; newType?: string; newAuthType?: string; ips?: unknown; enabled?: boolean };
    const sample = row.sample || !supplierConfigured();
    if (body.action === "rotate") {
      if (sample) {
        const octet = 20 + Math.floor(Math.random() * 200);
        await prisma.proxyInstance.update({ where: { id: row.id }, data: { publicIp: `203.0.113.${octet}`, connectIp: `203.0.113.${octet}` } });
      } else {
        await rotateIp(row.supplierProxyId);
        await refreshProxyRecord(row.id);
      }
    } else if (body.action === "protocol") {
      if (!body.newType) throw new HttpError(400, "Choose a protocol.");
      if (sample) await prisma.proxyInstance.update({ where: { id: row.id }, data: { proxyType: body.newType } });
      else {
        await changeProtocol(row.supplierProxyId, body.newType);
        await refreshProxyRecord(row.id);
      }
    } else if (body.action === "auth") {
      const ips = ipsOf(body.ips);
      if (body.newAuthType !== "USERNAME_PASSWORD" && body.newAuthType !== "IP_WHITELIST") {
        throw new HttpError(400, "Choose a sign-in method.");
      }
      if (sample) {
        await prisma.proxyInstance.update({
          where: { id: row.id },
          data: body.newAuthType === "IP_WHITELIST"
            ? { whitelistedIps: ips, username: null, password: null }
            : { whitelistedIps: [], username: row.username ?? "sample_user", password: row.password ?? "sample-pass" },
        });
      } else {
        await changeAuth(row.supplierProxyId, body.newAuthType, ips);
        await refreshProxyRecord(row.id);
      }
    } else if (body.action === "whitelist") {
      const ips = ipsOf(body.ips);
      if (sample) await prisma.proxyInstance.update({ where: { id: row.id }, data: { whitelistedIps: ips } });
      else {
        await whitelistIps(row.supplierProxyId, ips);
        await refreshProxyRecord(row.id);
      }
    } else if (body.action === "auto-extend") {
      const enabled = Boolean(body.enabled);
      if (sample) await prisma.proxyInstance.update({ where: { id: row.id }, data: { autoExtendEnabled: enabled } });
      else {
        await setAutoExtend(row.supplierProxyId, enabled);
        await prisma.proxyInstance.update({ where: { id: row.id }, data: { autoExtendEnabled: enabled } });
      }
    } else {
      throw new HttpError(400, "Unknown action.");
    }
    const fresh = await prisma.proxyInstance.findUniqueOrThrow({ where: { id: row.id }, include: cardInclude });
    return NextResponse.json({ proxy: toProxyCard(fresh) });
  } catch (error) {
    return jsonError(error);
  }
}
