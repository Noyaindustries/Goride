import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "La connexion par téléphone n'est plus disponible." },
    { status: 410 },
  );
}
