import { DataTable } from "@/components/DataTable";
import OrderInputs from "@/components/OrderInputs";
import { Separator } from "@/components/ui/separator";
import { orderColumns } from "@/lib/orderTableCols";
import { getOrders } from "@/lib/supabase/actions/orders";

const Home = async () => {
 const raw = await getOrders();
 console.log(raw);

 const data = raw.map((order) => {
  const products = order.order_items.map((item) => ({
   name: item.product.name,
   quantity: item.quantity,
   price: item.product.selling_price,
  }));

  const totalPrice = products.reduce((acc, p) => acc + p.quantity * p.price, 0);

  return {
   id: order.id,
   customerName: order.customer.name,
   phone: String(order.customer.phone),
   city: order.customer.city,
   address: order.customer.address,
   products,
   totalPrice,
   createdAt: order.created_at,
  };
 });
 return (
  <div className="container py-30 flex flex-col gap-7">
   <OrderInputs />
   <Separator />
   <div className="flex flex-col gap-4">
    <h2 className="text-lg font-semibold">Orders</h2>
    <DataTable data={data} columns={orderColumns} />
   </div>
  </div>
 );
};

export default Home;
