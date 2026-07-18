import {
  BookingStatus,
  FuelType,
  IdentityStatus,
  ParkingZoneType,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  ProfileType,
  Transmission,
  UserRole,
  VehicleStatus,
} from "@prisma/client";
import { ensureDefaultFleetCategories } from "../src/lib/fleet/categories";
import { getVehicleImageUrl, resolveVehicleImageGallery } from "../src/lib/vehicle-images";
import {
  buildDefaultSpecs,
  buildPanorama360FromGallery,
  defaultInteriorHotspots,
} from "../src/lib/fleet/vehicle-specs";
import { initialVehicleCoords } from "../src/lib/fleet/seed-locations";
import { seedVehicleConditionData } from "../src/lib/fleet/seed-condition";
import { hashPassword } from "../src/lib/password";
import { DEFAULT_CURRENCY, eurToXof } from "../src/lib/currency";
import { ensureUserReferralCode } from "../src/lib/promotions/referral";

const prisma = new PrismaClient();
const SEED_MARKER = "goride-seed-v2";

type CityHub = {
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string;
};

type VehicleInput = {
  city: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: Transmission;
  fuelType: FuelType;
  seats: number;
  doors: number;
  pricePerDay: number;
  mileage: number;
  fuelLevel: number;
  features: string[];
  licensePlate: string;
  status?: VehicleStatus;
};

const cityHubs: CityHub[] = [
  {
    city: "Abidjan",
    address: "Boulevard de la République, Plateau, Abidjan",
    latitude: 5.324,
    longitude: -4.02,
    phone: "+225 27 20 30 40 50",
  },
  {
    city: "Bouaké",
    address: "Avenue de la République, Bouaké",
    latitude: 7.69,
    longitude: -5.031,
    phone: "+225 31 63 50 60 70",
  },
  {
    city: "Yamoussoukro",
    address: "Quartier Administratif, Yamoussoukro",
    latitude: 6.827,
    longitude: -5.289,
    phone: "+225 30 64 70 80 90",
  },
  {
    city: "San-Pédro",
    address: "Zone industrielle, San-Pédro",
    latitude: 4.737,
    longitude: -6.636,
    phone: "+225 34 71 80 90 00",
  },
  {
    city: "Korhogo",
    address: "Avenue Ouezzin Coulibaly, Korhogo",
    latitude: 9.458,
    longitude: -5.63,
    phone: "+225 36 86 90 00 10",
  },
];

const cityHubByName = new Map(cityHubs.map((hub) => [hub.city, hub]));

const vehicles: VehicleInput[] = [
  {
    city: "Abidjan",
    brand: "Renault",
    model: "Clio V",
    year: 2024,
    category: "economique",
    transmission: Transmission.manuelle,
    fuelType: FuelType.essence,
    seats: 5,
    doors: 5,
    pricePerDay: 35,
    mileage: 12000,
    fuelLevel: 85,
    features: ["Bluetooth", "Climatisation", "USB"],
    licensePlate: "AB-123-CD",
  },
  {
    city: "Abidjan",
    brand: "Peugeot",
    model: "208",
    year: 2024,
    category: "economique",
    transmission: Transmission.manuelle,
    fuelType: FuelType.essence,
    seats: 5,
    doors: 5,
    pricePerDay: 32,
    mileage: 9800,
    fuelLevel: 70,
    features: ["Apple CarPlay", "Radar arrière"],
    licensePlate: "CD-234-EF",
  },
  {
    city: "Abidjan",
    brand: "Peugeot",
    model: "3008",
    year: 2025,
    category: "suv",
    transmission: Transmission.automatique,
    fuelType: FuelType.hybride,
    seats: 5,
    doors: 5,
    pricePerDay: 72,
    mileage: 8000,
    fuelLevel: 90,
    features: ["GPS", "Caméra de recul", "Apple CarPlay", "Toit panoramique"],
    licensePlate: "EF-456-GH",
  },
  {
    city: "Abidjan",
    brand: "Tesla",
    model: "Model 3",
    year: 2025,
    category: "electrique",
    transmission: Transmission.automatique,
    fuelType: FuelType.electrique,
    seats: 5,
    doors: 4,
    pricePerDay: 95,
    mileage: 5000,
    fuelLevel: 100,
    features: ["Autopilot", "Superchargeur", "Toit vitré"],
    licensePlate: "IJ-789-KL",
  },
  {
    city: "Abidjan",
    brand: "Mercedes",
    model: "Classe E",
    year: 2024,
    category: "luxe",
    transmission: Transmission.automatique,
    fuelType: FuelType.diesel,
    seats: 5,
    doors: 4,
    pricePerDay: 145,
    mileage: 11000,
    fuelLevel: 80,
    features: ["Cuir Nappa", "Burmester", "Massage"],
    licensePlate: "LM-901-NO",
    status: VehicleStatus.reserve,
  },
  {
    city: "Abidjan",
    brand: "Volkswagen",
    model: "Golf 8",
    year: 2024,
    category: "compacte",
    transmission: Transmission.automatique,
    fuelType: FuelType.essence,
    seats: 5,
    doors: 5,
    pricePerDay: 45,
    mileage: 14000,
    fuelLevel: 65,
    features: ["Digital Cockpit", "ACC", "Lane Assist"],
    licensePlate: "PQ-345-RS",
  },
  {
    city: "Bouaké",
    brand: "BMW",
    model: "Série 3",
    year: 2024,
    category: "premium",
    transmission: Transmission.automatique,
    fuelType: FuelType.diesel,
    seats: 5,
    doors: 4,
    pricePerDay: 110,
    mileage: 15000,
    fuelLevel: 75,
    features: ["Cuir", "GPS premium", "Régulateur adaptatif"],
    licensePlate: "MN-012-OP",
  },
  {
    city: "Bouaké",
    brand: "Citroën",
    model: "ë-C4",
    year: 2025,
    category: "compacte",
    transmission: Transmission.automatique,
    fuelType: FuelType.electrique,
    seats: 5,
    doors: 5,
    pricePerDay: 48,
    mileage: 3000,
    fuelLevel: 95,
    features: ["Charge rapide", "Head-up display", "Sièges chauffants"],
    licensePlate: "QR-345-ST",
  },
  {
    city: "Bouaké",
    brand: "Toyota",
    model: "Yaris Cross",
    year: 2024,
    category: "suv",
    transmission: Transmission.automatique,
    fuelType: FuelType.hybride,
    seats: 5,
    doors: 5,
    pricePerDay: 58,
    mileage: 7200,
    fuelLevel: 88,
    features: ["Toyota Safety Sense", "JBL", "Hayon électrique"],
    licensePlate: "TU-678-VW",
  },
  {
    city: "Bouaké",
    brand: "Audi",
    model: "A4 Avant",
    year: 2023,
    category: "premium",
    transmission: Transmission.automatique,
    fuelType: FuelType.diesel,
    seats: 5,
    doors: 5,
    pricePerDay: 98,
    mileage: 22000,
    fuelLevel: 60,
    features: ["Virtual Cockpit", "Matrix LED", "Hayon mains libres"],
    licensePlate: "WX-901-YZ",
    status: VehicleStatus.en_location,
  },
  {
    city: "Yamoussoukro",
    brand: "Fiat",
    model: "500",
    year: 2024,
    category: "economique",
    transmission: Transmission.manuelle,
    fuelType: FuelType.essence,
    seats: 4,
    doors: 3,
    pricePerDay: 28,
    mileage: 6500,
    fuelLevel: 92,
    features: ["Toit ouvrant", "Bluetooth"],
    licensePlate: "AA-111-BB",
  },
  {
    city: "Yamoussoukro",
    brand: "Hyundai",
    model: "Tucson",
    year: 2025,
    category: "suv",
    transmission: Transmission.automatique,
    fuelType: FuelType.hybride,
    seats: 5,
    doors: 5,
    pricePerDay: 65,
    mileage: 4100,
    fuelLevel: 78,
    features: ["Caméra 360°", "Sièges ventilés", "Charge sans fil"],
    licensePlate: "CC-222-DD",
  },
  {
    city: "Yamoussoukro",
    brand: "Renault",
    model: "Zoé",
    year: 2024,
    category: "electrique",
    transmission: Transmission.automatique,
    fuelType: FuelType.electrique,
    seats: 5,
    doors: 5,
    pricePerDay: 42,
    mileage: 8900,
    fuelLevel: 88,
    features: ["Charge rapide DC", "Régénération"],
    licensePlate: "EE-333-FF",
  },
  {
    city: "Yamoussoukro",
    brand: "Porsche",
    model: "Cayenne",
    year: 2024,
    category: "luxe",
    transmission: Transmission.automatique,
    fuelType: FuelType.hybride,
    seats: 5,
    doors: 5,
    pricePerDay: 220,
    mileage: 9500,
    fuelLevel: 55,
    features: ["Sport Chrono", "Air suspension", "Bose"],
    licensePlate: "GG-444-HH",
    status: VehicleStatus.maintenance,
  },
  {
    city: "San-Pédro",
    brand: "Dacia",
    model: "Sandero",
    year: 2024,
    category: "economique",
    transmission: Transmission.manuelle,
    fuelType: FuelType.essence,
    seats: 5,
    doors: 5,
    pricePerDay: 25,
    mileage: 18000,
    fuelLevel: 72,
    features: ["Climatisation", "USB"],
    licensePlate: "II-555-JJ",
  },
  {
    city: "San-Pédro",
    brand: "Kia",
    model: "Sportage",
    year: 2025,
    category: "suv",
    transmission: Transmission.automatique,
    fuelType: FuelType.hybride,
    seats: 5,
    doors: 5,
    pricePerDay: 62,
    mileage: 5200,
    fuelLevel: 84,
    features: ["Highway Driving Assist", "Toit panoramique"],
    licensePlate: "KK-666-LL",
  },
  {
    city: "San-Pédro",
    brand: "Peugeot",
    model: "e-208",
    year: 2025,
    category: "electrique",
    transmission: Transmission.automatique,
    fuelType: FuelType.electrique,
    seats: 5,
    doors: 5,
    pricePerDay: 44,
    mileage: 2800,
    fuelLevel: 97,
    features: ["i-Cockpit 3D", "Charge 100 kW"],
    licensePlate: "MM-777-NN",
  },
  {
    city: "San-Pédro",
    brand: "Volvo",
    model: "XC60",
    year: 2024,
    category: "premium",
    transmission: Transmission.automatique,
    fuelType: FuelType.hybride,
    seats: 5,
    doors: 5,
    pricePerDay: 105,
    mileage: 13000,
    fuelLevel: 68,
    features: ["Pilot Assist", "Cuir", "Bowers & Wilkins"],
    licensePlate: "OO-888-PP",
  },
  {
    city: "Korhogo",
    brand: "Mini",
    model: "Cooper",
    year: 2024,
    category: "compacte",
    transmission: Transmission.automatique,
    fuelType: FuelType.essence,
    seats: 4,
    doors: 3,
    pricePerDay: 52,
    mileage: 7600,
    fuelLevel: 81,
    features: ["Toit décapotable", "Harman Kardon"],
    licensePlate: "QQ-999-RR",
  },
  {
    city: "Korhogo",
    brand: "BMW",
    model: "X5",
    year: 2025,
    category: "luxe",
    transmission: Transmission.automatique,
    fuelType: FuelType.diesel,
    seats: 7,
    doors: 5,
    pricePerDay: 165,
    mileage: 6200,
    fuelLevel: 73,
    features: ["7 places", "Sky Lounge", "Driving Assistant Pro"],
    licensePlate: "SS-000-TT",
  },
  {
    city: "Korhogo",
    brand: "Tesla",
    model: "Model Y",
    year: 2025,
    category: "electrique",
    transmission: Transmission.automatique,
    fuelType: FuelType.electrique,
    seats: 5,
    doors: 5,
    pricePerDay: 108,
    mileage: 3400,
    fuelLevel: 96,
    features: ["Autopilot", "Hayon électrique", "Heat pump"],
    licensePlate: "UU-111-VV",
  },
  {
    city: "Korhogo",
    brand: "Renault",
    model: "Captur",
    year: 2024,
    category: "suv",
    transmission: Transmission.manuelle,
    fuelType: FuelType.essence,
    seats: 5,
    doors: 5,
    pricePerDay: 40,
    mileage: 11500,
    fuelLevel: 77,
    features: ["Easy Link", "Rétroviseurs rabattables"],
    licensePlate: "WW-222-XX",
  },
];

async function ensureCityInfrastructure() {
  const parkingCount = await prisma.parkingZone.count();
  if (parkingCount === 0) {
    for (const hub of cityHubs) {
      await prisma.parkingZone.create({
        data: {
          name: `Stationnement ${hub.city}`,
          city: hub.city,
          type: ParkingZoneType.stationnement,
          centerLat: hub.latitude,
          centerLng: hub.longitude,
          radiusKm: 2.5,
        },
      });
      await prisma.parkingZone.create({
        data: {
          name: `Free-floating ${hub.city}`,
          city: hub.city,
          type: ParkingZoneType.free_floating,
          centerLat: hub.latitude,
          centerLng: hub.longitude,
          radiusKm: 25,
        },
      });
      await prisma.parkingZone.create({
        data: {
          name: `Point GoRide ${hub.city}`,
          city: hub.city,
          type: ParkingZoneType.agence,
          centerLat: hub.latitude,
          centerLng: hub.longitude,
          radiusKm: 0.4,
        },
      });
    }
  }

  const chargingCount = await prisma.chargingStation.count();
  if (chargingCount === 0) {
    for (const hub of cityHubs) {
      await prisma.chargingStation.create({
        data: {
          name: `Recharge GoRide ${hub.city}`,
          city: hub.city,
          address: hub.address,
          latitude: hub.latitude + 0.006,
          longitude: hub.longitude + 0.004,
          powerKw: 150,
          connectorTypes: ["CCS2", "Type 2"],
          availableSlots: 3,
          totalSlots: 4,
        },
      });
      await prisma.chargingStation.create({
        data: {
          name: `Hub rapide ${hub.city}`,
          city: hub.city,
          latitude: hub.latitude - 0.005,
          longitude: hub.longitude + 0.007,
          powerKw: 50,
          connectorTypes: ["Type 2", "CHadeMO"],
          availableSlots: 2,
          totalSlots: 6,
        },
      });
    }
  }
}

async function ensureVehicles() {
  for (const vehicle of vehicles) {
    const hub = cityHubByName.get(vehicle.city);
    if (!hub) {
      throw new Error(`Ville introuvable pour ${vehicle.city}`);
    }

    const { city: _city, status, pricePerDay, ...data } = vehicle;

    const gallery = resolveVehicleImageGallery(
      vehicle.brand,
      vehicle.model,
      vehicle.category,
    );
    const specs = buildDefaultSpecs({
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      category: vehicle.category,
      fuelType: vehicle.fuelType,
      transmission: vehicle.transmission,
      seats: vehicle.seats,
    });
    const gps = initialVehicleCoords(hub.latitude, hub.longitude, vehicle.licensePlate);

    await prisma.vehicle.upsert({
      where: { licensePlate: vehicle.licensePlate },
      create: {
        ...data,
        city: hub.city,
        address: hub.address,
        pickupPhone: hub.phone,
        pricePerDay: eurToXof(pricePerDay),
        currency: DEFAULT_CURRENCY,
        imageUrl: gallery[0],
        imageUrls: gallery,
        panorama360Urls: buildPanorama360FromGallery(gallery),
        interiorTourUrl: gallery[Math.min(1, gallery.length - 1)] ?? gallery[0],
        interiorHotspots: defaultInteriorHotspots(),
        specs,
        description: `${vehicle.brand} ${vehicle.model} (${vehicle.year}) — catégorie ${vehicle.category}, disponible en location chez GoRide.`,
        color: vehicle.category === "luxe" || vehicle.category === "premium" ? "Noir métallisé" : "Blanc nacré",
        status: status ?? VehicleStatus.disponible,
        ...gps,
        locationUpdatedAt: new Date(),
      },
      update: {
        ...data,
        city: hub.city,
        address: hub.address,
        pickupPhone: hub.phone,
        pricePerDay: eurToXof(pricePerDay),
        currency: DEFAULT_CURRENCY,
        imageUrl: gallery[0],
        imageUrls: gallery,
        panorama360Urls: buildPanorama360FromGallery(gallery),
        interiorTourUrl: gallery[Math.min(1, gallery.length - 1)] ?? gallery[0],
        interiorHotspots: defaultInteriorHotspots(),
        specs,
        description: `${vehicle.brand} ${vehicle.model} (${vehicle.year}) — catégorie ${vehicle.category}, disponible en location chez GoRide.`,
        color: vehicle.category === "luxe" || vehicle.category === "premium" ? "Noir métallisé" : "Blanc nacré",
        status: status ?? VehicleStatus.disponible,
        ...gps,
        locationUpdatedAt: new Date(),
      },
    });
  }

  return vehicles.length;
}

async function ensureDemoUsers() {
  const passwordHash = await hashPassword("GoRide2026!");
  const demoUsers = [
    {
      email: "marie.dupont@demo.goride.fr",
      passwordHash,
      name: "Marie Dupont",
      phone: "+225 07 12 34 56 78",
      profileType: ProfileType.personnel,
      identityStatus: IdentityStatus.verifie,
      licenseVerified: true,
      role: UserRole.user,
    },
    {
      email: "jean.martin@demo.goride.fr",
      passwordHash,
      name: "Jean Martin",
      phone: "+225 05 98 76 54 32",
      profileType: ProfileType.personnel,
      identityStatus: IdentityStatus.en_cours,
      licenseVerified: false,
      role: UserRole.user,
    },
    {
      email: "sophie.bernard@demo.goride.fr",
      passwordHash,
      name: "Sophie Bernard",
      phone: "+225 01 55 44 33 22",
      profileType: ProfileType.professionnel,
      identityStatus: IdentityStatus.verifie,
      licenseVerified: true,
      role: UserRole.user,
    },
    {
      email: "admin@demo.goride.fr",
      passwordHash,
      name: "Admin Démo",
      phone: "+225 07 00 00 00 01",
      profileType: ProfileType.personnel,
      identityStatus: IdentityStatus.verifie,
      licenseVerified: true,
      role: UserRole.admin,
    },
  ];

  const byEmail = new Map<string, string>();

  for (const user of demoUsers) {
    const record = await prisma.user.upsert({
      where: { email: user.email },
      create: user,
      update: {
        name: user.name,
        phone: user.phone,
        profileType: user.profileType,
        identityStatus: user.identityStatus,
        licenseVerified: user.licenseVerified,
        role: user.role,
        passwordHash: user.passwordHash,
      },
    });
    await ensureUserReferralCode(record.id, record.name);
    byEmail.set(user.email, record.id);
  }

  return byEmail;
}

async function ensureDemoBookings(userIds: Map<string, string>) {
  const existing = await prisma.booking.findFirst({
    where: { pickupNotes: SEED_MARKER },
  });
  if (existing) {
    return 0;
  }

  const vehicleRecords = await prisma.vehicle.findMany({
    where: {
      licensePlate: {
        in: ["AB-123-CD", "MN-012-OP", "CC-222-DD", "KK-666-LL", "SS-000-TT"],
      },
    },
  });
  const vehicleByPlate = new Map(
    vehicleRecords.map((v) => [v.licensePlate, v])
  );

  const marieId = userIds.get("marie.dupont@demo.goride.fr");
  const jeanId = userIds.get("jean.martin@demo.goride.fr");
  const sophieId = userIds.get("sophie.bernard@demo.goride.fr");
  if (!marieId || !jeanId || !sophieId) {
    return 0;
  }

  const now = new Date();
  const day = 24 * 60 * 60 * 1000;

  const scenarios: Array<{
    userId: string;
    plate: string;
    city: string;
    startDate: Date;
    endDate: Date;
    status: BookingStatus;
    paid?: boolean;
  }> = [
    {
      userId: marieId,
      plate: "AB-123-CD",
      city: "Abidjan",
      startDate: new Date(now.getTime() + 2 * day),
      endDate: new Date(now.getTime() + 5 * day),
      status: BookingStatus.en_attente,
    },
    {
      userId: jeanId,
      plate: "MN-012-OP",
      city: "Bouaké",
      startDate: new Date(now.getTime() - 1 * day),
      endDate: new Date(now.getTime() + 2 * day),
      status: BookingStatus.en_cours,
    },
    {
      userId: sophieId,
      plate: "CC-222-DD",
      city: "Yamoussoukro",
      startDate: new Date(now.getTime() - 10 * day),
      endDate: new Date(now.getTime() - 7 * day),
      status: BookingStatus.terminee,
      paid: true,
    },
    {
      userId: marieId,
      plate: "KK-666-LL",
      city: "San-Pédro",
      startDate: new Date(now.getTime() + 7 * day),
      endDate: new Date(now.getTime() + 10 * day),
      status: BookingStatus.confirmee,
    },
    {
      userId: jeanId,
      plate: "SS-000-TT",
      city: "Korhogo",
      startDate: new Date(now.getTime() - 20 * day),
      endDate: new Date(now.getTime() - 17 * day),
      status: BookingStatus.annulee,
    },
  ];

  let count = 0;

  for (const scenario of scenarios) {
    const vehicle = vehicleByPlate.get(scenario.plate);
    if (!vehicle) continue;

    const rentalDays = Math.max(
      1,
      Math.ceil((scenario.endDate.getTime() - scenario.startDate.getTime()) / day),
    );
    const totalPrice = rentalDays * 24 * vehicle.pricePerDay;

    const booking = await prisma.booking.create({
      data: {
        userId: scenario.userId,
        vehicleId: vehicle.id,
        pickupCity: scenario.city,
        startDate: scenario.startDate,
        endDate: scenario.endDate,
        status: scenario.status,
        totalPrice,
        currency: DEFAULT_CURRENCY,
        pickupNotes: SEED_MARKER,
      },
    });
    count++;

    if (scenario.paid) {
      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          userId: scenario.userId,
          amount: totalPrice,
          currency: DEFAULT_CURRENCY,
          status: PaymentStatus.paye,
          method: PaymentMethod.carte,
          paidAt: scenario.endDate,
        },
      });
    }
  }

  return count;
}

async function ensurePromoCampaigns(organizationId?: string) {
  const flashEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const campaigns = [
    {
      code: "FLASH20",
      kind: "flash" as const,
      title: "Offre flash −20 %",
      description: "Réduction limitée sur votre prochaine location.",
      discountType: "percent" as const,
      discountValue: 20,
      maxDiscount: 50_000,
      flashEndsAt,
      maxRedemptions: 200,
    },
    {
      code: "BIENVENUE15",
      kind: "standard" as const,
      title: "Bienvenue −15 %",
      description: "Première réservation avec ce code.",
      discountType: "percent" as const,
      discountValue: 15,
      maxDiscount: 30_000,
      maxRedemptions: 500,
    },
    {
      code: "FIXE5000",
      kind: "standard" as const,
      title: "5 000 XOF offerts",
      description: "Remise fixe sur le montant de la location.",
      discountType: "fixed" as const,
      discountValue: 5_000,
      minBookingAmount: 20_000,
    },
  ];

  for (const c of campaigns) {
    await prisma.promoCampaign.upsert({
      where: { code: c.code },
      create: { ...c, isActive: true },
      update: { isActive: true, flashEndsAt: c.flashEndsAt, title: c.title, description: c.description },
    });
  }

  if (organizationId) {
    await prisma.promoCampaign.upsert({
      where: { code: "ENTREPRISE10" },
      create: {
        code: "ENTREPRISE10",
        kind: "corporate",
        title: "Contrat entreprise −10 %",
        description: "Réservé aux membres GoRide Entreprise Démo.",
        discountType: "percent",
        discountValue: 10,
        organizationId,
        isActive: true,
      },
      update: { isActive: true, organizationId },
    });
  }
}

async function ensureDemoOrganization(userIds: Map<string, string>) {
  const org = await prisma.organization.upsert({
    where: { slug: "goride-demo" },
    create: {
      name: "GoRide Entreprise Démo",
      slug: "goride-demo",
      domain: "demo.goride.fr",
      ssoEnabled: true,
      ssoProvider: "oidc",
      corporateDiscountPercent: 10,
      cashbackPercent: 2,
    },
    update: {
      ssoEnabled: true,
      corporateDiscountPercent: 10,
      cashbackPercent: 2,
    },
  });

  for (const email of ["admin@demo.goride.fr", "sophie.bernard@demo.goride.fr"]) {
    const userId = userIds.get(email);
    if (!userId) continue;
    await prisma.organizationMember.upsert({
      where: {
        organizationId_userId: { organizationId: org.id, userId },
      },
      create: { organizationId: org.id, userId, role: email.startsWith("admin") ? "admin" : "member" },
      update: {},
    });
  }

  return org;
}

async function ensureHomeBanners() {
  const { ensureDefaultHomeBanners } = await import("../src/lib/admin/home-banners");
  await ensureDefaultHomeBanners();
}

async function main() {
  await ensureDefaultFleetCategories();
  const vehicleCount = await ensureVehicles();
  await ensureHomeBanners();
  await ensureCityInfrastructure();
  await seedVehicleConditionData(prisma);
  const userIds = await ensureDemoUsers();
  const demoOrg = await ensureDemoOrganization(userIds);
  await ensurePromoCampaigns(demoOrg.id);
  const bookingCount = await ensureDemoBookings(userIds);

  console.log(
    `Seed terminé : ${cityHubs.length} villes, ${vehicleCount} véhicules, ${userIds.size} utilisateurs démo, ${bookingCount} réservations démo.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
