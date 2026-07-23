import { promises as fs } from "fs";
import path from "path";

import { env } from "@/lib/env";
import { type StorageDriver } from "./types";

// turbopackIgnore: the uploads dir is runtime config — tracing a dynamic
// cwd-relative path would pull the whole project into the build output.
const baseDir = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  env.STORAGE_LOCAL_DIR,
);

/** Resolve a key inside the uploads dir; null when it escapes it (traversal). */
export function resolveLocalPath(key: string) {
  const filePath = path.resolve(/*turbopackIgnore: true*/ baseDir, key);
  return filePath.startsWith(baseDir + path.sep) ? filePath : null;
}

export const localDriver: StorageDriver = {
  async put(key, body) {
    const filePath = resolveLocalPath(key);
    if (!filePath) throw new Error(`Invalid storage key: ${key}`);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, body);
  },
  async delete(key) {
    const filePath = resolveLocalPath(key);
    if (filePath) await fs.rm(filePath, { force: true });
  },
  getUrl(key) {
    return `${env.NEXT_PUBLIC_APP_URL}/api/files/${key}`;
  },
};
