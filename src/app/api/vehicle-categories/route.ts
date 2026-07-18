import { NextResponse } from "next/server";
import { listFleetCategories } from "@/lib/fleet/categories";

/** Liste publique des catégories véhicules (filtres catalogue). */
export async function GET() {
  const categories = await listFleetCategories();
  return NextResponse.json({
    categories: categories.map((c) => ({
      slug: c.slug,
      label: c.label,
    })),
  });
}
