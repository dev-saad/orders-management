import NumberFlow, { continuous } from "@number-flow/react";

const NumberFlowPrice = ({
 value,
 trailingZero,
}: {
 value: number;
 trailingZero?: boolean;
}) => {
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
   willChange
  />
 );
};

export default NumberFlowPrice;
