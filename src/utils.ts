import path from "path";
import fs from "fs/promises";
import { dirname } from "path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const B_URL = process.env.SERVER;

if (!B_URL) throw new Error("Nestkeep server url not provided");

const interval_between_backup = Number(process.env.BACKUP_INTERVAL ?? 7);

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
  type: "err" | "suc" | "log";
  message: string;
}

const write_log = true;
export async function log(message: LogMsg) {
  if (!write_log) return;
  const date = new Date();
  const format = `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
  const format_message = `${format} ${message.type === "err" ? "[Error]" : message.type === "log" ? "[LOG]" : "[Success]"}: ${message.message}\n`;
  console.log(format_message);
  const log_path = path.join("/var/log/mybackup", "mybackup.txt");
  fs.appendFile(log_path, format_message, "utf-8");
}

export async function read_dir_json(): Promise<Dir> {
  const pth = new URL("../dir.json", import.meta.url);
  const json = await fs.readFile(pth, { encoding: "utf-8" });
  return JSON.parse(json) as Dir;
}

const head = path.join(__dirname, "../head.txt");
export async function create_current_head() {
  if (!existsSync(head)) {
    const date_now = Date.now();
    writeFileSync(head, date_now.toString());
    return { required: true, last_backup_date: date_now };
  }
}

export async function update_current_head(updated_date: number) {
  await create_current_head();

  writeFileSync(head, updated_date.toString());
}

export async function is_backup_required() {
  const create = await create_current_head();
  if (create) return create;
  // 7 days
  const date = readFileSync(head, { encoding: "utf-8" });
  const new_date = new Date(Number(date)).getTime();
  const curr_date = Date.now();
  const diff = Math.round(Math.abs(curr_date - new_date) / 1000 / 60 / 60 / 24);
  if (diff >= interval_between_backup)
    return { required: true, last_backup_date: new_date };
  return { required: false, last_backup_date: new_date };
}
