// Is this module the script node was started with? `import.meta.url` percent-encodes a space and names the real file behind a
// symbolic link, while process.argv[1] is the path as it was typed. A plain comparison of the two is false in a folder with a
// space or behind a link, and the script then ends with exit code 0 without checking anything. Compare the real paths.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** `if (isMain(import.meta.url)) main();` */
export function isMain(url) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url));
  } catch {
    return false; // argv[1] is no file: node runs code from stdin or a string
  }
}
