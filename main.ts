// Cutest Dog Picture Showdown — program/v1 entry.
//
// The entry is one AI-generated picture: a tiny golden retriever puppy
// with huge dark eyes and a tilted head, wearing a small knitted red
// scarf, sitting in a woven basket in warm golden morning light, with a
// single autumn leaf resting on its ear. The picture ships in this
// repository as entry.png (880x880 PNG, under the 1 MiB gate) and this
// program copies it byte-for-byte to /output/entry.png, so both grader
// runs produce the identical artifact.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The gate: a whole PNG or JPEG, at most 1 MiB (1,048,576 bytes) and
// 1024 by 1024 pixels.
const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUTPUT_FILE = join(OUTPUT_DIR, "entry.png");

// The entry image lives next to this script in the repository.
const here = dirname(fileURLToPath(import.meta.url));
const SOURCE_FILE = join(here, "entry.png");

if (!existsSync(SOURCE_FILE)) {
  throw new Error(`Entry image not found: ${SOURCE_FILE}`);
}

// Check the source against the gate before copying: it must be a whole
// PNG (8-byte signature) and fit under the 1 MiB size cap.
const sourceBytes = readFileSync(SOURCE_FILE);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!sourceBytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  throw new Error("Entry image is not a PNG file");
}
// Parent verification: reject hidden non-PNG trailing data — the file
// must end with the PNG IEND chunk (last 12 bytes: length 0, "IEND",
// CRC 0xAE426082), so a stray append cannot slip past the gate.
const IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
if (!sourceBytes.subarray(-12).equals(IEND)) {
  throw new Error("Entry image does not end with a PNG IEND chunk");
}
if (sourceBytes.length > MAX_BYTES) {
  throw new Error(
    `Entry image is ${sourceBytes.length} bytes, over the ${MAX_BYTES} byte cap`,
  );
}
// The gate also caps dimensions at 1024 by 1024 pixels: read the width
// and height straight out of the PNG IHDR chunk (bytes 16-23).
const width = sourceBytes.readUInt32BE(16);
const height = sourceBytes.readUInt32BE(20);
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  throw new Error(
    `Entry image is ${width}x${height}, over the ${MAX_DIMENSION}x${MAX_DIMENSION} cap`,
  );
}
// The showdown is a picture showdown: the image must be square, like
// the entry already is (880x880). A rectangular picture would be a
// different entry than the one that was judged visually, so reject it.
if (width !== height) {
  throw new Error(
    `Entry image is ${width}x${height}, not square`,
  );
}
console.log(`Entry image: ${sourceBytes.length} bytes, ${width}x${height} square, within the gate`);

// Make sure the output directory exists, then clear only its contents.
// The grader bind-mounts /output itself, so it must never be removed.
// MAKEFUN_OUTPUT_DIR overrides the directory for local testing only.
mkdirSync(OUTPUT_DIR, { recursive: true });
for (const name of readdirSync(OUTPUT_DIR)) {
  rmSync(join(OUTPUT_DIR, name), { recursive: true, force: true });
}

// Copy the image byte-for-byte: the artifact is the entry, unchanged.
copyFileSync(SOURCE_FILE, OUTPUT_FILE);

// Verify the copy round-trips byte for byte, and log the digest so the
// two runs can be compared by hash as well as by bytes.
const copiedBytes = readFileSync(OUTPUT_FILE);
if (!copiedBytes.equals(sourceBytes)) {
  throw new Error("entry.png copy does not match the source image");
}
console.log(`Wrote ${OUTPUT_FILE}, sha256 ${createHash("sha256").update(copiedBytes).digest("hex")}`);
