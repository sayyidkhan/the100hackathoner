import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

// Compare fingerprints so the privacy check itself can live in the public repository.
const privateMailbox = "0881ef5b584bd013f68ca81e58fb766ef221a58e37bda759a81d9542ca9159cc";
const output = process.argv[2] ?? "dist";
const publicText = /\.(?:html?|[cm]?js|json|map|xml|svg|css|txt|csv|webmanifest)$/i;
const mailbox = /(?<![\w.%+-])[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/gi;

// Scan the complete files, including inline scripts, form actions and link attributes.
// Normalize the ASCII escapes used in URL, HTML and JavaScript strings first.
function decodeContactText(text) {
  return text
    .replace(/%([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\(?:x|u00)([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#x([\da-f]{1,4});/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d{1,5});/g, (_, decimal) => String.fromCharCode(Number(decimal)))
    .replace(/&commat;/gi, "@")
    .replace(/&period;/gi, ".");
}

const exposedFiles = [];
for (const entry of await readdir(output, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !publicText.test(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const content = decodeContactText(await readFile(file, "utf8"));
  for (const [address] of content.matchAll(mailbox)) {
    if (createHash("sha256").update(address.toLowerCase()).digest("hex") === privateMailbox) {
      exposedFiles.push(relative(output, file));
      break;
    }
  }
}

if (exposedFiles.length) {
  console.error("Private contact address found in the public build:");
  for (const file of exposedFiles) console.error("  " + file);
  process.exitCode = 1;
}
