import { z } from "zod";
import { EditOrderSchema, NewOrderSchema } from "../schemas/orderSchemas";
import { getOrders } from "../supabase/actions/server/orders";

// Data table product column
export type OrderItem = {
 name: string;
 quantity: number;
 price: number;
 variants: { name: string; option_name: string; option_value: string }[];
};

// Data table
// export type OrderTableRow = {
//  id: string;
//  status: Status;
//  customerName: string;
//  phone: string;
//  city: string;
//  address: string;
//  products: OrderItem[];
//  totalPrice: number;
//  createdAt: string;
// };

// //  Api Data
// export type OrderType = {
//  id: string;
//  status: Status;
//  delivery_address: string;
//  delivery_city: string;
//  created_at: string;
//  total: string;
//  customer: {
//   id: string;
//   name: string;
//   phone: number;
//   address: string;
//   city: string;
//  };
//  order_items: [
//   {
//    id?: string; // For edit order, this will be the order item ID
//    variants: { name: string; option_name: string; option_value: string }[];
//    product: {
//     id: string;
//     name: string;
//     selling_price: number;
//     buying_price: number;
//     packaging_cost: number;
//     extra_cost: number;
//    };
//    quantity: number;
//   }
//  ];
// };

export type OrdersType = Awaited<ReturnType<typeof getOrders>>["rows"];
export type OrderRow = OrdersType[number];

export type OrderFormInput = z.infer<typeof NewOrderSchema>;
export type OrderFormEdit = z.infer<typeof EditOrderSchema>;
