import NumberFlow, { continuous } from "@number-flow/react";
import { memo } from "react";

const NumberFlowPrice = memo(function NumberFlowPrice({
 value,
 trailingZero,
}: {
 value: number;
 trailingZero?: boolean;
}) {
 return (
  <NumberFlow
   value={value}
   format={{
    style: "currency",
    currency: "BDT",
    trailingZeroDisplay: trailingZero ? "auto" : "stripIfInteger",
    currencyDisplay: "narrowSymbol",
   }}
   locales="en-US"
   plugins={[continuous]}
   transformTiming={{ duration: 150 }}
   spinTiming={{ duration: 200 }}
   opacityTiming={{ duration: 150 }}
  />
 );
});

export default NumberFlowPrice;
