import { placeOrder, placeOrderSchema } from "@/lib/orders";
import { handle, ok } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const body = placeOrderSchema.parse(await req.json());
    const res = await placeOrder(body);
    return ok(res, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}
