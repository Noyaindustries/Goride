import path from "path";
import { normalizeUploadRelative } from "@/lib/uploads/path";

/**
 * Résout un chemin relatif sous une racine absolue (protection path traversal, y compris Windows).
 */
export function resolvePathUnderRoot(root: string, relative: string): string | null {
  const normalized = normalizeUploadRelative(relative);
  if (!normalized) return null;

  const rootResolved = path.resolve(root);
  const full = path.resolve(rootResolved, normalized);

  if (full === rootResolved) return null;
  if (!full.startsWith(`${rootResolved}${path.sep}`)) return null;

  return full;
}
