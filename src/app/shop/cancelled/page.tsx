import SignedInFrame from "@/components/account/SignedInFrame";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";

export default function ShopCancelledPage() {
  return (
    <SignedInFrame>
      <Card>
        <Heading title="Payment cancelled" lede="Nothing was purchased. You can try again from the product page." />
        <Button href="/academy">Back to the class</Button>
      </Card>
    </SignedInFrame>
  );
}
