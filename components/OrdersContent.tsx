"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { useDebounce } from "@/hooks/useDebounce";
import { orderColumns } from "@/lib/orderTableCols";
import { deleteOrders, OrderType } from "@/lib/supabase/actions/orders";
import { IdType } from "@/lib/types";
import { format } from "date-fns";
import { SearchIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { DataTable } from "./DataTable";
import DeleteAlertDialog from "./DeleteAlertDialog";
import InputWithLabel from "./InputWithLabel";
import OrderCardsWrapper from "./OrderCardsWrapper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

const OrdersContent = ({ data }: { data: OrderType[] }) => {
 const router = useRouter();
 const [dateRange, setDateRange] = useState<DateRange | undefined>({
  from: new Date(2025, 5, 12),
  to: new Date(2025, 5, 16),
 });
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 const [searchTerm, setSearchTerm] = useState("");
 const debounceInput = useDebounce(searchTerm);
 const buildHref = useBuildHref();
 const searchParams = useSearchParams();
 const [activeDataTab, setActiveDataTab] = useState("table");
 const arrangedData = data.map((order) => {
  const products = order.order_items.map((item) => ({
   name: item.product?.name,
   quantity: item?.quantity,
   price: item.product?.selling_price,
  }));

  const totalPrice = products.reduce((acc, p) => acc + p.quantity * p.price, 0);

  return {
   id: order?.id,
   customerName: order.customer?.name,
   phone: String(order.customer?.phone),
   city: order.customer?.city,
   address: order.customer?.address,
   products,
   totalPrice,
   createdAt: order?.created_at,
  };
 });
 useEffect(() => {
  setSearchTerm(searchParams.get("search") || "");
  setActiveDataTab(localStorage.getItem("orders-active-tab") || "table");
 }, []);
 useEffect(() => {
  router.push(buildHref("search", debounceInput), {
   scroll: false,
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [debounceInput]);
 useEffect(() => {
  if (dateRange && dateRange.from && dateRange.to) {
   router.push(
    buildHref(
     "dateRange",
     `["${format(
      dateRange.from.toISOString(),
      "MM/dd/yyyy"
     )} 00:00:00", "${format(
      dateRange.to.toISOString(),
      "MM/dd/yyyy"
     )} 23:59:59"]`
    ),
    {
     scroll: false,
    }
   );
  }
 }, [dateRange]);
 useEffect(() => {
  localStorage.setItem("orders-active-tab", activeDataTab);
 }, [activeDataTab]);

 return (
  <div>
   <Tabs
    defaultValue="table"
    className="w-full"
    value={activeDataTab}
    onValueChange={setActiveDataTab}>
    <div className="flex flex-col justify-between items-center mb-4 min-h-10 gap-4">
     <h2 className="text-lg font-semibold">Orders</h2>
     <div className="w-full flex flex-col sm:flex-row gap-3">
      {/* <div className="bg-muted text-muted-foreground inline-flex w-fit items-center justify-center rounded-lg p-3">
      <Button
       size="sm"
       variant={activeDataTab === "table" ? "outline" : "ghost"}
       value="table"
       onClick={(e) => setActiveDataTab((e.target as HTMLButtonElement).value)}>
       Table
      </Button>
      <Button
       size="sm"
       variant={activeDataTab === "card" ? "outline" : "ghost"}
       value="card"
       onClick={(e) => setActiveDataTab((e.target as HTMLButtonElement).value)}>
       Card
      </Button>
     </div> */}
      <TabsList className="mx-auto sm:ml-0">
       <TabsTrigger value="table">Table</TabsTrigger>
       <TabsTrigger value="card">Card</TabsTrigger>
      </TabsList>
      <InputWithLabel
       type="date"
       id="orderDateRange"
       numberOfMonth={2}
       setDate={setDateRange}
       date={dateRange}
       dateType="range"
       mainClass="w-full sm:w-fit"
      />
      <div className="flex gap-3">
       <InputWithLabel
        id="searchOrders"
        Icon={SearchIcon}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search by customer details or id"
       />
       {selectedRows.length > 0 && (
        <DeleteAlertDialog
         title="Are absolutely sure?"
         subtitle="This action cannot be undone. This will permanently delete the selected data."
         onClick={async () => {
          await deleteOrders(selectedRows)
           .catch((error) => toast.error(error))
           .finally(() => {
            router.refresh();
           });
         }}
        />
       )}
      </div>
     </div>
    </div>
    <TabsContent value="table">
     <DataTable
      data={arrangedData}
      columns={orderColumns}
      title="Orders"
      deleteAction={deleteOrders}
      setSelectedRows={setSelectedRows}
     />
    </TabsContent>
    <TabsContent value="card">
     <OrderCardsWrapper data={arrangedData} />
    </TabsContent>
   </Tabs>
  </div>
 );
};

export default OrdersContent;
