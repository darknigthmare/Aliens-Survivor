/* Deterministic packaging of generated masters; this does not create artwork.
 * Requires sharp. Re-export from the repository root with:
 * node scripts/export_environment_v122.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
let sharp;
try { sharp = require('sharp'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  sharp = require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'sharp'));
}
const root = path.resolve(__dirname, '..');
async function main() {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/environment-modules.v122.json'), 'utf8'));
  for (const sprite of manifest.sprites) {
    const target = path.join(root, sprite.path);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    await sharp(path.join(root, sprite.master))
      .resize(sprite.sizePx[0], sprite.sizePx[1], {fit: 'contain', background: {r: 0, g: 0, b: 0, alpha: 0}})
      .ensureAlpha().png({compressionLevel: 9, palette: false}).toFile(target);
    console.log(sprite.path);
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});
