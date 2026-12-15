import path from "path";
import dir from "./dir.json" with { type: "json" };
import fs from "fs/promises";
import stream from "fs";
import { check_last_updated, upload_buffer } from "./fetch.js";
import { log } from "./utils.js";
interface ReadInfo {
  path: string;
  ignore: string[];
  is_dir: boolean;
}

async function read_file(absolute_path: string) {
  log({ message: `Reading file ${absolute_path}`, type: "suc" });
  const readStream = stream.createReadStream(absolute_path);
  readStream.on("data", async (chunk) => {
    const buffer = chunk as Buffer;
    const res = await upload_buffer(buffer, absolute_path);
    if (res.msg) {
      log({ message: `Backup created for ${absolute_path}`, type: "suc" });
    }
  });
  readStream.on("end", () => {
    log({ message: `Finished reading file ${absolute_path}`, type: "suc" });
  });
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
        read_dir({ ...dir_info, path: absolute_path });
      } else {
        const is_upload_necessary = await check_last_updated(
          absolute_path,
          time_stamp,
        );
        if (is_upload_necessary.upload_file_data) {
          read_file(absolute_path);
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
    read_dir(dir_info);
  } else {
    const stats = await fs.stat(dir_info.path);
    const time_stamp = stats.mtimeMs;
    const is_upload_necessary = await check_last_updated(
      dir_info.path,
      time_stamp,
    );
    if (is_upload_necessary.upload_file_data) {
      read_file(dir_info.path);
    }
  }
}

for (const dir_info of dir.directory) {
  read_path(dir_info);
}
