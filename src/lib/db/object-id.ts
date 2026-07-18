import { randomBytes } from "crypto";

/** Identifiant MongoDB ObjectId (24 caractères hexadécimaux). */
export function newObjectIdString(): string {
  return randomBytes(12).toString("hex");
}
