import { cache } from "react";
import { buildPublicHomePayload } from "@/lib/public/home-payload";
import { getPublicBranding } from "@/lib/public/branding";

/** Déduplique les lectures home/branding entre RSC et routes API dans la même requête. */
export const getCachedPublicHomePayload = cache(buildPublicHomePayload);
export const getCachedPublicBranding = cache(getPublicBranding);
