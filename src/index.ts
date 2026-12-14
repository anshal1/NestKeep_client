import path from "path";
import dir from "./dir.json" with { type: "json" };
import fs from "fs/promises";
import { exec } from "child_process";
import stream from "fs";
interface ReadInfo {
  path: string;
  ignore: string[];
  is_dir: boolean;
}

interface LogMsg {
  type: "err" | "suc";
  message: string;
}

const write_log = false;

async function log(message: LogMsg) {
  if (!write_log) return;
  const date = new Date();
  const format = `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
  const format_message = `${format} ${message.type == "err" ? "[Error]" : "[Success]"}: ${message.message}\n`;
  const log_path = path.join("/var/log/mybackup", "mybackup.txt");
  fs.appendFile(log_path, format_message, "utf-8");
}

async function read_file(absolute_path: string) {
  log({ message: `Reading file ${absolute_path}`, type: "suc" });
  console.log("Reading ", absolute_path);
  const readStream = stream.createReadStream(absolute_path);
  readStream.on("data", (chunk) => {
    // console.log(chunk);
  });
  readStream.on("end", () => {
    console.log("Finished Reading ", absolute_path);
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
        read_file(absolute_path);
      }
    }
  } catch (err) {
    console.log("Error", err);
    log({ message: (err as Error).message, type: "err" });
  }
}

async function read_path(dir_info: ReadInfo) {
  if (dir_info.is_dir) {
    read_dir(dir_info);
  }
}

for (const dir_info of dir.directory) {
  read_path(dir_info);
}
