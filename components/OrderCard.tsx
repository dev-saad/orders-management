import { OrderRow } from "@/lib/orderTableCols";
import { deleteOrders } from "@/lib/supabase/actions/orders";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import DeleteAlertDialog from "./DeleteAlertDialog";
import { Badge } from "./ui/badge";
import {
 Card,
 CardAction,
 CardContent,
 CardDescription,
 CardFooter,
 CardHeader,
 CardTitle,
} from "./ui/card";
import { Separator } from "./ui/separator";

const OrderCard = ({ data }: { data: OrderRow }) => {
 const router = useRouter();
 const formatPrice = new Intl.NumberFormat("bn-BD", {
  style: "currency",
  currency: "BDT",
 });
 return (
  <Card>
   <CardHeader>
    <h5 className="text-base font-medium">{data?.customerName}</h5>
    <p className="text-sm text-muted-foreground">
     <b>Phone:</b> {data?.phone}
    </p>
    <p className="text-sm text-muted-foreground">
     <b>Address:</b> {data?.address}
    </p>
    <p className="text-sm text-muted-foreground">
     <b>City:</b> {data?.city}
    </p>
   </CardHeader>
   <Separator />
   <CardContent>
    <CardTitle className="text-sm">Products</CardTitle>
    <CardDescription>
     <ul className="text-sm list-disc ml-4">
      {data.products.map((product, i) => (
       <li key={i}>
        {product.name} × {product.quantity} @{" "}
        {formatPrice.format(product.price)} ={" "}
        {formatPrice.format(product.price * product.quantity)}
       </li>
      ))}
     </ul>
     <div className="mt-4">
      <b className="text-xs">Total:</b>{" "}
      <Badge variant="secondary">{formatPrice.format(data.totalPrice)}</Badge>
     </div>
    </CardDescription>
   </CardContent>
   <Separator />
   <CardFooter>
    <CardAction>
     <DeleteAlertDialog
      title="Are absolutely sure?"
      subtitle="This action cannot be undone. This will permanently delete the selected data."
      onClick={async () => {
       await deleteOrders([data.id])
        .catch((error) => toast.error(error))
        .finally(() => {
         router.refresh();
        });
      }}
     />
    </CardAction>
   </CardFooter>
  </Card>
 );
};

export default OrderCard;
