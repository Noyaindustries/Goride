import { NextResponse } from "next/server";
import { listCheckoutPaymentGroups, listPaymentMethods } from "@/lib/payment/methods";
import { isOrangeMoneyApiConfigured, isOrangeMoneyCiEnabled } from "@/lib/payment/orange-money/config";
import { isWaveApiConfigured, isWaveCiEnabled } from "@/lib/payment/wave/config";

export async function GET() {
  const methods = listPaymentMethods();
  const groups = listCheckoutPaymentGroups();

  return NextResponse.json({
    methods,
    groups,
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    waveConfigured: isWaveCiEnabled(),
    waveApiConfigured: isWaveApiConfigured(),
    orangeMoneyConfigured: isOrangeMoneyCiEnabled(),
    orangeMoneyApiConfigured: isOrangeMoneyApiConfigured(),
  });
}
