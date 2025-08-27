// app/api/steadfast/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
 try {
  const payload = await req.json();

  // Example fields from Steadfast (check their doc for actual structure)
  // const {
  //  notification_type,
  //  consignment_id,
  //  invoice,
  //  cod_amount,
  //  delivery_charge,
  //  tracking_message,
  //  status,
  // } = payload;

  console.log("Webhook received:", payload);

  // 👉 TODO: Update your Supabase `orders` table
  // match order by consignment_id and set new status
  // await supabase.from("orders").update({ status }).eq("invoice", consignment_id);

  return NextResponse.json({ success: true });
 } catch (err) {
  console.error("Webhook error:", err);
  return NextResponse.json({ success: false }, { status: 400 });
 }
}
