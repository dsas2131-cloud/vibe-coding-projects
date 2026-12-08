import { build } from 'esbuild';
import { mkdir, copyFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = path.join(root, 'public/mediapipe');

await mkdir(path.join(destination, 'wasm'), { recursive: true });

for (const filename of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm']) {
  await copyFile(path.join(root, 'node_modules/@mediapipe/tasks-vision/wasm', filename), path.join(destination, 'wasm', filename));
}

for (const [filename, bytes] of [['pose_landmarker_lite.task', 5777746], ['hand_landmarker.task', 7819105]]) {
  const model = await stat(path.join(destination, 'models', filename)).catch(() => null);
  if (model?.size !== bytes) throw new Error(`模型缺失或下载不完整：${filename}，请参阅 README.md 的模型安装说明。`);
}

// MediaPipe 的 WASM 加载器使用 importScripts，必须打包为经典 Worker（IIFE）。
await build({
  entryPoints: [path.join(root, 'src/motion/worker.js')],
  outfile: path.join(destination, 'vision-worker.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
});

console.log('MediaPipe worker、WASM 和模型文件已就绪。');
