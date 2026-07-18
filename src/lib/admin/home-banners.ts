import type { HomeBanner } from "@prisma/client";
import {
  HOME_BANNER_PLACEMENTS,
  type HomeBannerPlacement,
  type PublicHomeBanner,
  isHomeBannerPlacement,
} from "@/lib/public/home-banners";
import { prisma } from "@/lib/prisma";
import { DEFAULT_HOME_BANNER_SEEDS } from "@/lib/admin/home-banner-defaults";

export function toPublicHomeBanner(row: HomeBanner): PublicHomeBanner {
  return {
    placement: row.placement as HomeBannerPlacement,
    title: row.title,
    subtitle: row.subtitle,
    imageUrl: row.imageUrl,
    linkHref: row.linkHref,
    linkLabel: row.linkLabel,
  };
}

export async function listHomeBannersAdmin(): Promise<HomeBanner[]> {
  await ensureDefaultHomeBanners();
  const rows = await prisma.homeBanner.findMany({ orderBy: { placement: "asc" } });
  const byPlacement = new Map(rows.map((r) => [r.placement, r]));
  return HOME_BANNER_PLACEMENTS.map(
    (placement) =>
      byPlacement.get(placement) ?? {
        id: placement,
        placement,
        title: "",
        subtitle: null,
        imageUrl: null,
        linkHref: null,
        linkLabel: null,
        isActive: false,
        updatedAt: new Date(),
      },
  ) as HomeBanner[];
}

async function createHomeBannerSeeds(seeds: typeof DEFAULT_HOME_BANNER_SEEDS): Promise<void> {
  await Promise.all(
    seeds.map((seed) =>
      prisma.homeBanner.create({
        data: {
          placement: seed.placement,
          title: seed.title,
          subtitle: seed.subtitle,
          imageUrl: seed.imageUrl ?? null,
          linkHref: seed.linkHref,
          linkLabel: seed.linkLabel,
          isActive: true,
        },
      }),
    ),
  );
}

export async function ensureDefaultHomeBanners(): Promise<void> {
  const count = await prisma.homeBanner.count();
  if (count === 0) {
    await createHomeBannerSeeds(DEFAULT_HOME_BANNER_SEEDS);
    return;
  }

  const existing = await prisma.homeBanner.findMany({ select: { placement: true } });
  const existingPlacements = new Set(existing.map((row) => row.placement));
  const missing = DEFAULT_HOME_BANNER_SEEDS.filter((seed) => !existingPlacements.has(seed.placement));
  if (missing.length > 0) {
    await createHomeBannerSeeds(missing);
  }

  await migrateLegacyHomeBannerPlacements();
}

/** Ancien emplacement after_hero → sous catégorie Électrique */
async function migrateLegacyHomeBannerPlacements(): Promise<void> {
  const electriqueExists = await prisma.homeBanner.findUnique({
    where: { placement: "after_category_electrique" },
  });
  if (electriqueExists) return;

  const afterHero = await prisma.homeBanner.findUnique({
    where: { placement: "after_hero" },
  });
  if (!afterHero) return;

  await prisma.homeBanner.update({
    where: { placement: "after_hero" },
    data: { placement: "after_category_electrique" },
  });
}

export async function getActiveHomeBanners(): Promise<Partial<Record<HomeBannerPlacement, PublicHomeBanner>>> {
  await ensureDefaultHomeBanners();
  const rows = await prisma.homeBanner.findMany({ where: { isActive: true } });
  const out: Partial<Record<HomeBannerPlacement, PublicHomeBanner>> = {};
  for (const row of rows) {
    if (!isHomeBannerPlacement(row.placement)) continue;
    if (!row.title.trim()) continue;
    out[row.placement] = toPublicHomeBanner(row);
  }
  return out;
}

export async function upsertHomeBanner(input: {
  placement: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  linkHref?: string | null;
  linkLabel?: string | null;
  isActive: boolean;
}): Promise<HomeBanner> {
  if (!isHomeBannerPlacement(input.placement)) {
    throw new Error("Emplacement de bannière invalide.");
  }
  return prisma.homeBanner.upsert({
    where: { placement: input.placement },
    create: {
      placement: input.placement,
      title: input.title.trim(),
      subtitle: input.subtitle?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      linkHref: input.linkHref?.trim() || null,
      linkLabel: input.linkLabel?.trim() || null,
      isActive: input.isActive,
    },
    update: {
      title: input.title.trim(),
      subtitle: input.subtitle?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      linkHref: input.linkHref?.trim() || null,
      linkLabel: input.linkLabel?.trim() || null,
      isActive: input.isActive,
    },
  });
}
