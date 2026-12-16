# NestKeep Client

**Your files. Your server. Your backups.**

NestKeep Client is a lightweight directory backup utility that scans configured files and directories, detects file modifications, and uploads updated files to a self-hosted NestKeep Server.

It is designed to work with your own home server, giving you control over where your backups are stored.

## Features

- **Directory Backup:** Back up individual files or entire directories.
- **Change Detection:** Uses file modification timestamps to determine whether a file needs to be uploaded.
- **Selective Backup:** Configure which directories and files should be backed up.
- **Ignore Rules:** Exclude specific files and directories from backups.
- **Chunked Uploads:** Reads and uploads files as streams in chunks rather than loading entire files into memory.
- **Self-Hosted:** Sends backups directly to your own NestKeep Server.
- **Lightweight:** Built with Node.js and TypeScript.

## Related Repository

**[NestKeep Server](https://github.com/anshal1/NestKeep_server)** – The server component responsible for receiving uploaded files and maintaining your backups.

## How It Works

NestKeep Client communicates with a NestKeep Server to determine which files need backing up.

1. **Server Check:** Checks whether the NestKeep Server is running.
2. **Directory Scanning:** Reads configured directories and recursively scans their contents.
3. **Change Detection:** Sends each file's absolute path and last modification timestamp to the server.
4. **Upload Decision:** The server determines whether the file needs to be uploaded.
5. **File Upload:** If an upload is required, the client reads the file as a stream and sends its contents in chunks.
6. **Completion:** Notifies the server when the upload is complete.

## Requirements

- Node.js
- A running NestKeep Server
- Configured backup directories

## Configuration

NestKeep Client uses a directory configuration file to define which paths should be backed up.
Add dir.json in the root of the project

Example configuration:

```json
{
  "directory": [
    {
      "path": "/home/user/Documents",
      "is_dir": true,
      "ignore": ["node_modules", ".git", "dist"]
    },
    {
      "path": "/home/user/important.txt",
      "is_dir": false,
      "ignore": []
    }
  ]
}
```

| Property | Description                                               |
| -------- | --------------------------------------------------------- |
| `path`   | Absolute path of the file or directory to back up.        |
| `is_dir` | Whether the configured path is a directory.               |
| `ignore` | Names of files or directories to exclude during scanning. |

## Installation

Clone the repository:

```bash
git clone https://github.com/anshal1/NestKeep_client
cd NestKeep_client
```

Install dependencies:

```bash
npm install
```

## Usage

Make sure your [NestKeep Server](https://github.com/anshal1/NestKeep_server) is running and accessible to the client.

Start the client:

```bash
npm run dev
```

The client will scan the configured paths and upload files that require backing up.

## Backup Scheduling

It is recommended to run NestKeep Client as a **cron job** with a suitable interval between backup executions.
Avoid scheduling overlapping backup executions, as multiple simultaneous runs may interfere with file uploads.

## Architecture

NestKeep consists of two independent components:

- **NestKeep Client:** Scans local files, detects modifications, and handles uploads.
- **NestKeep Server:** Receives uploaded files and stores them in the configured backup directory.

The client communicates with the server over HTTP.

## Tech Stack

- Node.js
- TypeScript
- HTTP
- Node.js File System and Stream APIs

## Project Status

NestKeep Client is currently under development. Its core directory scanning, modification detection, and file upload workflow are implemented.

## License

MIT
