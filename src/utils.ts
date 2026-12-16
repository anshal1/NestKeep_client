import path from "path";
import fs from "fs/promises";

export const B_URL = process.env.SERVER;

if (!B_URL) throw new Error("Nestkeep server url not provided");

export interface ReadInfo {
  path: string;
  ignore: string[];
  is_dir: boolean;
}

interface Dir {
  directory: ReadInfo[];
  message: string;
}

interface LogMsg {
  type: "err" | "suc";
  message: string;
}

const write_log = true;
export async function log(message: LogMsg) {
  if (!write_log) return;
  const date = new Date();
  const format = `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
  const format_message = `${format} ${message.type == "err" ? "[Error]" : "[Success]"}: ${message.message}\n`;
  console.log(format_message);
  const log_path = path.join("/var/log/mybackup", "mybackup.txt");
  fs.appendFile(log_path, format_message, "utf-8");
}

export async function read_dir_json(): Promise<Dir> {
  const pth = new URL("../dir.json", import.meta.url);
  const json = await fs.readFile(pth, { encoding: "utf-8" });
  return JSON.parse(json) as Dir;
}
