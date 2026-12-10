import "server-only";
import { currentUser } from "@/lib/access";
import { getPricingPolicy } from "@/lib/proxies/pricing";
import { getOrCreateWallet, listTransactions, toTxnView } from "@/lib/wallet/service";
import type { WalletTxnView } from "@/lib/proxies/types";

export async function shellData(): Promise<{
  user: { id: string; name: string | null; email: string; role: string } | null;
  wallet: { balance: string; currency: string } | null;
  transactions: WalletTxnView[];
}> {
  const user = await currentUser();
  if (!user) return { user: null, wallet: null, transactions: [] };
  try {
    const policy = await getPricingPolicy();
    const wallet = await getOrCreateWallet(user.id, policy.currency);
    const transactions = await listTransactions(user.id, 12);
    return {
      user,
      wallet: { balance: wallet.balance, currency: wallet.currency },
      transactions: transactions.map(toTxnView),
    };
  } catch {
    return { user, wallet: null, transactions: [] };
  }
}
