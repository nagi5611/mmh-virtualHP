// Copy prebuilt SuperSplat Viewer static files into school-3dgs-metaverse/viewer/
import { cpSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const source = join(root, 'node_modules', '@playcanvas', 'supersplat-viewer', 'public');
const target = join(root, 'school-3dgs-metaverse', 'viewer');

if (!existsSync(source)) {
    console.error('Missing package public folder. Run: npm install');
    process.exit(1);
}

if (existsSync(target)) {
    rmSync(target, { recursive: true, force: true });
}
mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true });
console.log(`Copied SuperSplat Viewer to ${target}`);