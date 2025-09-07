import {
 Table,
 TableBody,
 TableCell,
 TableFooter,
 TableHead,
 TableHeader,
 TableRow,
} from "@/components/ui/table";
import { OrderRow } from "@/lib/types/orderTypes";
import { VariantOption } from "@/lib/types/productTypes";
import { cn, discountPercent, formatPrice } from "@/lib/utils";

const OrderTableView = ({ order }: { order: OrderRow }) => {
 return (
  <div className="">
   <div className="w-full overflow-x-auto">
    <Table className="border-b">
     <TableHeader className="bg-secondary">
      <TableRow>
       <TableHead className="w-14">#</TableHead>
       <TableHead className="w-[40%]">Product</TableHead>
       <TableHead>Variants</TableHead>
       <TableHead className="text-right">Qty</TableHead>
       <TableHead className="text-right">Unit</TableHead>
       <TableHead className="text-right">Total</TableHead>
      </TableRow>
     </TableHeader>
     <TableBody>
      {order?.order_items?.map((item, index) => {
       const p = item.product;
       const name = p?.name ?? "Unknown product";
       const qty = Number(item.quantity ?? 0);
       const unit = Number(item.selling_price ?? p?.selling_price ?? 0);
       const lineTotal = Number(item.total ?? qty * unit);
       const variants = item.variants as VariantOption[];

       return (
        <TableRow key={item.id} className="">
         <TableCell className="">{index + 1}</TableCell>
         <TableCell className="font-medium whitespace-normal">{name}</TableCell>
         <TableCell>
          {!!variants?.length
           ? variants?.map((variant) => variant.option_name)
           : "-"}
         </TableCell>
         <TableCell className="text-right">{qty}</TableCell>
         <TableCell className="text-right">{formatPrice(unit)}</TableCell>
         <TableCell className="text-right font-medium">
          {formatPrice(lineTotal)}
         </TableCell>
        </TableRow>
       );
      })}
      {order?.order_items?.length === 0 && (
       <TableRow className="">
        <TableCell colSpan={5} className="text-center text-muted-foreground">
         No items found
        </TableCell>
       </TableRow>
      )}
     </TableBody>
    </Table>
   </div>

   {/* Summary */}
   <div className="w-full max-w-xs ml-auto mt-4">
    <Table>
     <TableBody>
      <TableRow className="border-b-0">
       <TableCell className="text-muted-foreground">Subtotal</TableCell>
       <TableCell className="text-right">
        {formatPrice(order?.subtotal)}
       </TableCell>
      </TableRow>

      {!!order?.discount && (
       <TableRow className="border-b-0">
        <TableCell className="text-muted-foreground">
         Discount ({discountPercent(order.subtotal, order.discount)}%)
        </TableCell>
        <TableCell className="text-right">
         {formatPrice(order?.discount)}
        </TableCell>
       </TableRow>
      )}

      <TableRow>
       <TableCell className="text-muted-foreground">Delivery</TableCell>
       <TableCell className="text-right">
        {order?.delivery_charge === 0
         ? "Free"
         : formatPrice(order?.delivery_charge)}
       </TableCell>
      </TableRow>

      <TableRow className="border-b-0">
       <TableCell className="text-muted-foreground">Total</TableCell>
       <TableCell className="text-right font-bold">
        {formatPrice(order?.total)}
       </TableCell>
      </TableRow>

      <TableRow className="border-b-0">
       <TableCell className="text-muted-foreground">Paid</TableCell>
       <TableCell className="text-right font-bold">
        {formatPrice(order?.paid)}
       </TableCell>
      </TableRow>
     </TableBody>
     <TableFooter>
      <TableRow>
       <TableCell className="text-muted-foreground">Cod</TableCell>
       <TableCell
        className={cn(
         "text-right font-bold text-base",
         order?.due === 0 && "text-green-600"
        )}>
        {order?.due === 0 ? "Paid" : formatPrice(order?.due)}
       </TableCell>
      </TableRow>
     </TableFooter>
    </Table>
   </div>
  </div>
 );
};

export default OrderTableView;
