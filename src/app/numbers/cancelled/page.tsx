import SignedInFrame from "@/components/account/SignedInFrame";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";

export default function NumberCancelledPage() {
  return (
    <SignedInFrame>
      <Card>
        <Heading title="Payment cancelled" lede="The number was not ordered." />
        <Button href="/numbers">Back to numbers</Button>
      </Card>
    </SignedInFrame>
  );
}
