/**
 * R2 helper functions — copied from web/src/lib/r2.ts
 */

/**
 * Parse r2:// URL into bucket and key
 * Input: "r2://earningshawk/nvidia/2026/Q3/job_id/rendered.mp4"
 * Output: { bucket: "earningshawk", key: "nvidia/2026/Q3/job_id/rendered.mp4" }
 */
export function parseR2Url(url: string): { bucket: string; key: string } | null {
  if (!url || !url.startsWith('r2://')) return null;

  const path = url.replace('r2://', '');
  const firstSlash = path.indexOf('/');
  if (firstSlash === -1) return null;

  return {
    bucket: path.substring(0, firstSlash),
    key: path.substring(firstSlash + 1),
  };
}

/**
 * Get object from R2 using native binding
 */
export async function getR2Object(
  r2: R2Bucket,
  key: string
): Promise<R2ObjectBody | null> {
  try {
    return await r2.get(key);
  } catch (error) {
    console.error(`Error getting R2 object ${key}:`, error);
    return null;
  }
}

/**
 * Get JSON from R2
 */
export async function getR2Json<T>(
  r2: R2Bucket,
  key: string
): Promise<T | null> {
  const object = await getR2Object(r2, key);
  if (!object) return null;

  try {
    const text = await object.text();
    return JSON.parse(text) as T;
  } catch (error) {
    console.error(`Error parsing R2 JSON ${key}:`, error);
    return null;
  }
}
