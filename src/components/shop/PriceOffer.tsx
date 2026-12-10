import type { PriceOfferView } from "@/lib/shop/compare-at";

export function PriceOffer({
  offer,
  size = "md",
}: {
  offer: PriceOfferView | null;
  size?: "sm" | "md";
}) {
  if (!offer) return null;
  return (
    <span className={`wp-price wp-price-${size}`}>
      {offer.compareLabel && <s>{offer.compareLabel}</s>}
      <strong>{offer.label}</strong>
      {offer.percent != null && (
        <span className="wp-discount">Discount · {offer.percent}% off</span>
      )}
    </span>
  );
}
