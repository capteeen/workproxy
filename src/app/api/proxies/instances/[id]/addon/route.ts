import { NextResponse } from "next/server";
import { jsonError, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { payAddonByCard, payAddonFromWallet, quoteAddon } from "@/lib/proxies/addon";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json() as {
      phase?: string;
      kind?: string;
      periodInMonths?: number;
      bandwidthGb?: number;
      expectedAmount?: string;
    };
    if (body.kind !== "EXTEND" && body.kind !== "BANDWIDTH") throw new HttpError(400, "Choose extend or bandwidth.");
    if (body.phase === "quote") {
      return NextResponse.json(await quoteAddon(user, id, body.kind, body.periodInMonths, body.bandwidthGb));
    }
    if (body.phase === "card") {
      return NextResponse.json(await payAddonByCard(user, request, id, body.kind, body.periodInMonths, body.bandwidthGb, body.expectedAmount));
    }
    return NextResponse.json(await payAddonFromWallet(user, id, body.kind, body.periodInMonths, body.bandwidthGb, body.expectedAmount));
  } catch (error) {
    return jsonError(error);
  }
}
