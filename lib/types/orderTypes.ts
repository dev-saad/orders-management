import { Status } from "../enums/orderEnums";

// Data table product column
export type OrderItem = {
 name: string;
 quantity: number;
 price: number;
};

// Data table
export type OrderTableRow = {
 id: string;
 status: Status;
 customerName: string;
 phone: string;
 city: string;
 address: string;
 products: OrderItem[];
 totalPrice: number;
 createdAt: string;
};

//  Api Data
export type OrderType = {
 id: string;
 status: Status;
 created_at: string;
 customer: {
  id: string;
  name: string;
  phone: number;
  address: string;
  city: string;
 };
 order_items: [
  {
   product: {
    id: string;
    name: string;
    selling_price: number;
   };
   quantity: number;
  }
 ];
};
