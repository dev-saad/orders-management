import { statusOptions } from "@/lib/options";
import {
 deleteOrders,
 updateOrder,
} from "@/lib/supabase/actions/server/orders";
import { OrderTableRow } from "@/lib/types/orderTypes";
import { formatPrice } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import DeleteAlertDialog from "../../global/DeleteAlertDialog";
import InputWithLabel from "../../global/InputWithLabel";
import { Badge } from "../../ui/badge";
import {
 Card,
 CardAction,
 CardContent,
 CardDescription,
 CardFooter,
 CardHeader,
 CardTitle,
} from "../../ui/card";
import { Separator } from "../../ui/separator";

const OrderCard = ({ data }: { data: OrderTableRow }) => {
 const router = useRouter();
 return (
  <Card>
   <CardHeader>
    <InputWithLabel
     id="editOrderStatus"
     type="select"
     options={statusOptions}
     mainClass="w-[105px]"
     className="border-0 px-0 shadow-none !ring-0 dark:bg-transparent mb-4"
     value={data.status}
     setValue={async (val) => {
      await updateOrder(data.id, {
       status: val,
      });
     }}
     btnSize="sm"
     optionStyle="badge"
    />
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
     <ul className="text-sm list-disc ml-4 space-y-1">
      {data.products.map((product, i) => (
       <li key={i}>
        <div className="flex flex-col gap-1">
         <p>
          {product.name} × {product.quantity} @ {formatPrice(product.price)} ={" "}
          {formatPrice(product.quantity * product.price)}
         </p>
         {product.variants && <Separator />}
         <div className=" gap-1 inline-flex">
          {product.variants?.map((variant) => (
           <Badge key={variant.name}>
            {variant.name}: {variant.option_name}
           </Badge>
          ))}
         </div>
        </div>
       </li>
      ))}
     </ul>
     <div className="mt-4">
      <b className="text-xs">Total:</b>{" "}
      <Badge variant="secondary">{formatPrice(data.totalPrice)}</Badge>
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
       toast.loading("Deleting order", { id: "delete-order" });
       try {
        await deleteOrders([data.id]);
        toast.success("Order deleted successfully");
       } catch (error) {
        toast.error(error instanceof Error && error.message);
       } finally {
        router.refresh();
        toast.dismiss("delete-order");
       }
      }}
     />
    </CardAction>
   </CardFooter>
  </Card>
 );
};

export default OrderCard;
