import "dotenv/config";
import path from "path";

import fs from "fs/promises";
import stream from "fs";
import {
  check_last_updated,
  ping,
  send_upload_complete_msg,
  upload_buffer,
} from "./fetch.js";
import { log, read_dir_json, type ReadInfo } from "./utils.js";

async function read_file(absolute_path: string) {
  try {
    return new Promise(async (resolve) => {
      log({ message: `Reading file ${absolute_path}`, type: "suc" });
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
        log({ message: `Finished reading file ${absolute_path}`, type: "suc" });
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
async function main() {
  if (!(await ping())) {
    throw new Error("Backup server is not running");
  }
  const dir = await read_dir_json();
  log({ message: "Backup creation started", type: "suc" });
  console.log("Backup creation started");
  let que = [];
  for (const dir_info of dir.directory) {
    const start = Date.now();
    if (que.length <= 3 && dir.directory.length > 3) {
      que.push(read_path(dir_info));
      continue;
    } else {
      que = [read_dir(dir_info)];
    }
    await Promise.allSettled(que);
    console.log(`End: ${(Date.now() - start) / 1000}s`);
    que = [];
  }
  log({ message: "Backup creation finished", type: "suc" });
  console.log("Backup creation finished");
}
main();
