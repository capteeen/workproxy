import SignedInFrame from "@/components/account/SignedInFrame";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";

export default function ProxyCancelledPage() {
  return (
    <SignedInFrame>
      <Card>
        <Heading title="Payment cancelled" lede="The proxy was not bought." />
        <Button href="/proxies">Back to proxies</Button>
      </Card>
    </SignedInFrame>
  );
}
