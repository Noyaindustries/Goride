export type FleetCarType = "eco" | "suv" | "luxe" | "electrique";

export type FleetCar = {
  name: string;
  cat: string;
  type: FleetCarType;
  price: string;
  fuel: string;
  seats: number;
  trans: string;
  badge: "new" | "eco" | "hot" | "";
  badgeType: "badge-new" | "badge-eco" | "badge-hot" | "";
};

export const fleetCars: FleetCar[] = [
  {
    name: "Renault Clio",
    cat: "Économique",
    type: "eco",
    price: "12 500",
    fuel: "Essence",
    seats: 5,
    trans: "Manuelle",
    badge: "hot",
    badgeType: "badge-hot",
  },
  {
    name: "Toyota Corolla",
    cat: "Berline",
    type: "eco",
    price: "18 000",
    fuel: "Hybride",
    seats: 5,
    trans: "Automatique",
    badge: "",
    badgeType: "",
  },
  {
    name: "Hyundai Tucson",
    cat: "SUV",
    type: "suv",
    price: "28 000",
    fuel: "Essence",
    seats: 5,
    trans: "Automatique",
    badge: "new",
    badgeType: "badge-new",
  },
  {
    name: "BMW X5",
    cat: "SUV Premium",
    type: "suv",
    price: "55 000",
    fuel: "Diesel",
    seats: 7,
    trans: "Automatique",
    badge: "",
    badgeType: "",
  },
  {
    name: "Mercedes Classe E",
    cat: "Luxe",
    type: "luxe",
    price: "75 000",
    fuel: "Diesel",
    seats: 5,
    trans: "Automatique",
    badge: "",
    badgeType: "",
  },
  {
    name: "Tesla Model 3",
    cat: "Électrique",
    type: "electrique",
    price: "42 000",
    fuel: "Électrique",
    seats: 5,
    trans: "Automatique",
    badge: "eco",
    badgeType: "badge-eco",
  },
  {
    name: "Kia Sportage",
    cat: "SUV",
    type: "suv",
    price: "24 500",
    fuel: "Hybride",
    seats: 5,
    trans: "Automatique",
    badge: "new",
    badgeType: "badge-new",
  },
  {
    name: "Peugeot 208",
    cat: "Économique",
    type: "eco",
    price: "11 000",
    fuel: "Essence",
    seats: 5,
    trans: "Manuelle",
    badge: "",
    badgeType: "",
  },
  {
    name: "Porsche Cayenne",
    cat: "Luxe SUV",
    type: "luxe",
    price: "120 000",
    fuel: "Hybride",
    seats: 5,
    trans: "Automatique",
    badge: "",
    badgeType: "",
  },
];

export const fleetIcons: Record<FleetCarType, string> = {
  eco: "fa-car",
  suv: "fa-truck-pickup",
  luxe: "fa-gem",
  electrique: "fa-bolt",
};

export type ModalType = "login" | "register" | "reserve" | "contact" | "howitworks";

export type ReservePayload = {
  vehicleId?: string;
  carName?: string;
  carPrice?: string;
  pricePerDay?: number;
  currency?: string;
  startDate?: string;
  endDate?: string;
  agencyCity?: string;
};
