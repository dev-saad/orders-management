import { OrderTableRow } from "@/lib/types/orderTypes";
import { isToday } from "date-fns";
import { Card, CardContent, CardDescription } from "../ui/card";
import OrderCard from "./OrderCard";

const OrderCardsWrapper = ({ data }: { data: OrderTableRow[] }) => {
 return (
  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
   {data.length > 0 ? (
    data.map((row) => <OrderCard key={row.id} data={row} />)
   ) : (
    <Card className="col-span-4">
     <CardContent>
      <CardDescription className="flex justify-center items-center  min-h-[100px]">
       {isToday(new Date())
        ? "You haven't added any orders today."
        : "No results found."}
      </CardDescription>
     </CardContent>
    </Card>
   )}
  </div>
 );
};

export default OrderCardsWrapper;
