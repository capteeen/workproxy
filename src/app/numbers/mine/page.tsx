import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountShell from "@/components/account/AccountShell";
import MyNumbers from "@/components/numbers/MyNumbers";
import { currentUser } from "@/lib/access";
import { listMyNumbers } from "@/lib/numbers/purchase";
import { shellData } from "@/lib/shell-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My numbers" };

export default async function MyNumbersPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/login?next=/numbers/mine");
  const [data, numbers] = await Promise.all([
    shellData(),
    listMyNumbers(user.id),
  ]);
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions}>
      <MyNumbers numbers={numbers} />
    </AccountShell>
  );
}
