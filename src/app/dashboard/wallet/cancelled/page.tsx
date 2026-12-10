import { redirect } from "next/navigation";
import SignedInFrame from "@/components/account/SignedInFrame";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";
import { currentUser } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function WalletCancelledPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  return (
    <SignedInFrame>
      <Card>
        <Heading title="Top-up cancelled" lede="No money was added. You can try another amount." />
        <Button href="/dashboard/wallet">Back to Fund Wallet</Button>
      </Card>
    </SignedInFrame>
  );
}
