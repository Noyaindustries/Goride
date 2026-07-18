import { NextRequest, NextResponse } from "next/server";
import { FAQ_ARTICLES } from "@/lib/customer-support/knowledge-base";
import { searchFaq } from "@/lib/customer-support/faq-search";
import {
  getSupportMeta,
  normalizeSupportLocale,
} from "@/lib/customer-support/config";
import { FAQ_CATEGORY_LABELS } from "@/lib/customer-support/ui-labels";

export async function GET(request: NextRequest) {
  const locale = normalizeSupportLocale(request.nextUrl.searchParams.get("locale"));
  const q = request.nextUrl.searchParams.get("q") ?? "";

  const meta = await getSupportMeta();
  const faq = q.trim() ? searchFaq(locale, q) : searchFaq(locale, "");

  const categories = [...new Set(FAQ_ARTICLES.map((a) => a.categoryId))].map((id) => ({
    id,
    label: FAQ_CATEGORY_LABELS[id]?.[locale] ?? id,
  }));

  return NextResponse.json({
    meta,
    locale,
    categories,
    faq,
    articleCount: FAQ_ARTICLES.length,
  });
}
