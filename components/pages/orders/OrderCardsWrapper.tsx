import { OrderTableRow } from "@/lib/types/orderTypes";
import { Card, CardContent, CardDescription } from "../../ui/card";
import OrderCard from "./OrderCard";

const OrderCardsWrapper = ({ data }: { data: OrderTableRow[] }) => {
 return (
  <div className="grid grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-3 @5xl:grid-cols-4 @7xl:grid-cols-5 gap-4">
   {data.length > 0 ? (
    data.map((row) => <OrderCard key={row.id} data={row} />)
   ) : (
    <Card className="col-span-4">
     <CardContent>
      <CardDescription className="flex justify-center items-center  min-h-[100px]">
       No results.
      </CardDescription>
     </CardContent>
    </Card>
   )}
  </div>
 );
};

export default OrderCardsWrapper;
