/**
 * Test E2E API : connexion admin, upload photos, création véhicule.
 * Usage: node scripts/test-admin-add-vehicle.mjs [baseUrl]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BASE = process.argv[2] ?? "http://localhost:3000";

const ADMIN_EMAIL = "admin@demo.goride.fr";
const ADMIN_PASSWORD = "GoRide2026!";

function parseCookies(setCookieHeaders) {
  const jar = new Map();
  for (const line of setCookieHeaders) {
    const part = line.split(";")[0];
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    jar.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  return jar;
}

function cookieHeader(jar) {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

function fail(step, res, body) {
  console.error(`\n❌ ${step}`);
  console.error(`   HTTP ${res.status} ${res.statusText}`);
  console.error(`   ${typeof body === "string" ? body : JSON.stringify(body, null, 2)}`);
  process.exit(1);
}

async function main() {
  console.log(`\n🚗 Test ajout véhicule avec images — ${BASE}\n`);

  const img1 = path.join(ROOT, "public/payment/wave-ci.png");
  const img2 = path.join(ROOT, "public/payment/orange-money-ci.png");
  for (const p of [img1, img2]) {
    if (!fs.existsSync(p)) {
      console.error(`Image manquante: ${p}`);
      process.exit(1);
    }
  }

  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const loginBody = await loginRes.json().catch(() => ({}));
  if (!loginRes.ok) fail("Connexion admin", loginRes, loginBody);

  const setCookies = loginRes.headers.getSetCookie?.() ?? [];
  const jar = parseCookies(setCookies);
  if (!jar.size) fail("Connexion admin", loginRes, "Aucun cookie de session reçu");

  console.log("✓ Connexion admin OK");

  const formData = new FormData();
  formData.append("photos", new Blob([fs.readFileSync(img1)], { type: "image/png" }), "test-wave.png");
  formData.append(
    "photos",
    new Blob([fs.readFileSync(img2)], { type: "image/png" }),
    "test-orange.png",
  );

  const uploadRes = await fetch(`${BASE}/api/admin/vehicles/photos`, {
    method: "POST",
    headers: { Cookie: cookieHeader(jar) },
    body: formData,
  });
  const uploadBody = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok) fail("Upload photos", uploadRes, uploadBody);

  const imageUrls = uploadBody.urls ?? uploadBody.imageUrls ?? [];
  if (!Array.isArray(imageUrls) || imageUrls.length < 1) {
    fail("Upload photos", uploadRes, uploadBody);
  }
  console.log(`✓ Upload photos OK (${imageUrls.length} URL(s))`);
  for (const url of imageUrls) console.log(`  → ${url}`);

  const catRes = await fetch(`${BASE}/api/admin/vehicle-categories`, {
    headers: { Cookie: cookieHeader(jar) },
  });
  const catBody = await catRes.json().catch(() => ({}));
  const categories = catBody.categories ?? catBody;
  const categorySlug =
    Array.isArray(categories) && categories.length > 0
      ? (categories[0].slug ?? categories[0].id)
      : "economique";
  if (!catRes.ok) {
    console.log(`⚠ Catégories: HTTP ${catRes.status}, fallback "${categorySlug}"`);
  } else {
    console.log(`✓ Catégorie utilisée: ${categorySlug}`);
  }

  const plate = `TEST-${Date.now().toString(36).toUpperCase().slice(-8)}`;
  const vehiclePayload = {
    city: "Abidjan",
    brand: "Toyota",
    model: "Corolla Test",
    licensePlate: plate,
    year: 2023,
    pricePerDay: 25000,
    category: categorySlug,
    transmission: "automatique",
    fuelType: "essence",
    seats: 5,
    doors: 4,
    mileage: 12000,
    fuelLevel: 100,
    description: "Véhicule créé par test automatisé (images)",
    imageUrls,
    defaultRentalType: "horaire",
    operatesAbidjan: true,
    operatesHorsAbidjan: true,
    useCustomAbidjanPrice: true,
    useCustomHorsAbidjanPrice: true,
    customAbidjanPrice: 25000,
    customHorsAbidjanPrice: 28000,
    isFeatured: false,
  };

  const createRes = await fetch(`${BASE}/api/admin/vehicles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader(jar),
    },
    body: JSON.stringify(vehiclePayload),
  });
  const createBody = await createRes.json().catch(() => ({}));
  if (!createRes.ok) fail("Création véhicule", createRes, createBody);

  const vehicle = createBody.vehicle ?? createBody;
  const vehicleId = vehicle.id ?? vehicle.vehicleId;
  if (!vehicleId) fail("Création véhicule", createRes, createBody);

  console.log(`✓ Véhicule créé — id=${vehicleId}, plaque=${plate}`);

  const getRes = await fetch(`${BASE}/api/admin/vehicles/${vehicleId}`, {
    headers: { Cookie: cookieHeader(jar) },
  });
  const getBody = await getRes.json().catch(() => ({}));
  if (!getRes.ok) fail("Lecture véhicule", getRes, getBody);

  const saved = getBody.vehicle ?? getBody;
  const savedImages = saved.imageUrls ?? saved.images ?? [];
  console.log(`✓ Véhicule relu — ${savedImages.length} image(s) en base`);

  const publicRes = await fetch(`${BASE}/api/vehicles/${vehicleId}`);
  const publicBody = await publicRes.json().catch(() => ({}));
  if (publicRes.ok) {
    const pub = publicBody.vehicle ?? publicBody;
    const pubImages = pub.imageUrls ?? pub.images ?? [];
    console.log(`✓ API publique OK — ${pubImages.length} image(s) exposée(s)`);
  } else {
    console.log(`⚠ API publique: HTTP ${publicRes.status} (non bloquant)`);
  }

  console.log("\n✅ Test réussi\n");
  console.log(JSON.stringify({ vehicleId, licensePlate: plate, imageUrls: savedImages }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
