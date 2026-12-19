import path from "path";
import { config } from "dotenv";
import { dirname } from "path";
import { fileURLToPath } from "node:url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

config({ path: path.join(__dirname, "../.env") });

import fs from "fs/promises";
import stream from "fs";
const { is_backup_required, log, read_dir_json, update_current_head } =
  await import("./utils.js");
const { check_last_updated, ping, send_upload_complete_msg, upload_buffer } =
  await import("./fetch.js");
import type { ReadInfo } from "./utils.js";

async function read_file(absolute_path: string) {
  try {
    return new Promise(async (resolve) => {
      log({ message: `Reading file ${absolute_path}`, type: "log" });
      const readStream = stream.createReadStream(absolute_path, {
        highWaterMark: 1024 * 1024 * 50, // 50 mb
      });
      // upload one chunk at a time
      readStream.on("data", (chunk) => {
        const buffer = Buffer.from(chunk);
        const res = upload_buffer(buffer, absolute_path);
      });

      readStream.on("end", async () => {
        const success = await send_upload_complete_msg(absolute_path);
        log({ message: `Finished reading file ${absolute_path}`, type: "log" });
        if (success === 200) {
          log({ message: `Backup created for ${absolute_path}`, type: "suc" });
        } else {
          log({
            message: `Unable to create backup for ${absolute_path}`,
            type: "err",
          });
        }
        resolve(true);
      });
    });
  } catch (err) {
    log({ message: (err as Error).message, type: "err" });
  }
}

async function read_dir(dir_info: ReadInfo) {
  try {
    const list_dir = await fs.readdir(dir_info.path);
    for (const file_or_dir of list_dir) {
      const ignore = dir_info.ignore.find((d) => d.includes(file_or_dir));
      if (ignore) {
        continue;
      }
      const absolute_path = path.join(dir_info.path, file_or_dir);
      const stats = await fs.stat(absolute_path);
      const is_dir = stats.isFile() ? false : true;
      const time_stamp = stats.mtimeMs;
      // console.log(time_stamp);
      if (is_dir) {
        await read_dir({ ...dir_info, path: absolute_path });
      } else {
        const is_upload_necessary = await check_last_updated(
          absolute_path,
          time_stamp,
        );
        if (is_upload_necessary.upload_file_data) {
          await read_file(absolute_path);
        } else {
          continue;
        }
      }
    }
  } catch (err) {
    log({ message: (err as Error).message, type: "err" });
  }
}

async function read_path(dir_info: ReadInfo) {
  if (dir_info.is_dir) {
    await read_dir(dir_info);
  } else {
    const stats = await fs.stat(dir_info.path);
    const time_stamp = stats.mtimeMs;
    const is_upload_necessary = await check_last_updated(
      dir_info.path,
      time_stamp,
    );
    if (is_upload_necessary.upload_file_data) {
      await read_file(dir_info.path);
    }
  }
}

async function retry_ping(no_of_retry: number) {
  for (let i = 0; i < no_of_retry; i++) {
    const pinged = await ping();
    if (pinged) return true;
  }
  return false;
}

async function main() {
  const is_server_running = await retry_ping(5);
  if (!is_server_running) {
    throw new Error("Backup server is not running");
  }
  const is_required = await is_backup_required();
  if (!is_required.required) {
    log({
      message: `Backup not requred, Last backup was created at ${new Date(is_required.last_backup_date).toLocaleDateString()}`,
      type: "log",
    });
    return;
  }
  const dir = await read_dir_json();

  await log({ message: "Backup creation started", type: "log" });

  const batchSize = 3;

  const start = Date.now();
  for (let i = 0; i < dir.directory.length; i += batchSize) {
    const batch = dir.directory.slice(i, i + batchSize);

    await Promise.allSettled(batch.map((dir_info) => read_path(dir_info)));
  }
  console.log(`Total time taken: ${(Date.now() - start) / 1000}s`);

  await log({ message: "Backup creation finished", type: "log" });
  await update_current_head(Date.now());
}

main();
