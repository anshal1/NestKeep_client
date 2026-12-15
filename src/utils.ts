import path from "path";
import fs from "fs/promises";

export const B_URL = "http://192.168.1.12:5000";

interface LogMsg {
  type: "err" | "suc";
  message: string;
}

const write_log = false;
export async function log(message: LogMsg) {
  if (!write_log) return;
  const date = new Date();
  const format = `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
  const format_message = `${format} ${message.type == "err" ? "[Error]" : "[Success]"}: ${message.message}\n`;
  const log_path = path.join("/var/log/mybackup", "mybackup.txt");
  fs.appendFile(log_path, format_message, "utf-8");
}
