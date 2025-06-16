import { OrderRow } from "@/lib/orderTableCols";
import OrderCard from "./OrderCard";

const OrderCardsWrapper = ({ data }: { data: OrderRow[] }) => {
 return (
  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
   {data.map((row) => (
    <OrderCard key={row.id} data={row} />
   ))}
  </div>
 );
};

export default OrderCardsWrapper;
