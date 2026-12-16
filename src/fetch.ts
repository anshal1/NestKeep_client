import { B_URL, log } from "./utils.js";

interface CheckLastUpdated {
  upload_file_data: boolean;
  path: string;
  error?: string;
}

interface UploadBuffer {
  msg: string;
  error?: string;
}

export async function check_last_updated(
  absolute_path: string,
  last_updated_at: number,
): Promise<CheckLastUpdated> {
  try {
    const data = await fetch(`${B_URL}/file-changed`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ absolute_path, last_updated_at }),
    });
    const res = (await data.json()) as CheckLastUpdated;
    if (res.error) {
      throw new Error(res.error);
    }
    return res;
  } catch (err) {
    throw new Error(
      `Unable to check if file requires upload for ${absolute_path}\n Message: ${(err as Error).message}`,
    );
  }
}

export async function upload_buffer(buffer: Buffer, absolute_path: string) {
  try {
    const data = await fetch(
      `${B_URL}/upload/${encodeURIComponent(absolute_path)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
        },
        body: buffer,
      },
    );
    const res = (await data.json()) as UploadBuffer;
    if (res.error) {
      throw new Error(res.error);
    }
    return res;
  } catch (err) {
    throw new Error(
      `Unable to create backup for ${absolute_path}\n Message: ${(err as Error).message}`,
    );
  }
}

export async function ping() {
  try {
    const data = await fetch(`${B_URL}/ping`);
    if (data.status !== 200) throw new Error("Backup server is not running");
    const res = (await data.json()) as { running: boolean };
    return res.running;
  } catch (err) {
    log({
      message: (err as Error).message,
      type: "err",
    });
    return false;
  }
}
export async function send_upload_complete_msg(absolute_path: string) {
  const data = await fetch(
    `${B_URL}/upload-complete/${encodeURIComponent(absolute_path)}`,
  );

  return data.status;
}
