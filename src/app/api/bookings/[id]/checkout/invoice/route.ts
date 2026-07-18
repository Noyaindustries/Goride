import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { issueCheckoutInvoice } from "@/lib/checkout/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const invoice = await issueCheckoutInvoice(id, user.id);
    return NextResponse.json(invoice);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Facture impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
