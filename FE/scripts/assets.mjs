import {
  mkdir,
  copyFile,
  readdir,
  stat,
  writeFile,
  rename,
} from 'node:fs/promises'
const ocr = 'public/ocr'
await mkdir(ocr, { recursive: true })
for (const name of await readdir('node_modules/onnxruntime-web/dist')) {
  if (/^ort-wasm-.*\.(wasm|mjs)$/.test(name))
    await copyFile(
      'node_modules/onnxruntime-web/dist/' + name,
      ocr + '/' + name,
    )
}
for (const lang of ['eng', 'fra']) {
  const name = lang + '.traineddata.gz'
  await copyFile(
    'node_modules/@tesseract.js-data/' + lang + '/4.0.0_best_int/' + name,
    ocr + '/' + name,
  )
}
await copyFile(
  'node_modules/tesseract.js/dist/worker.min.js',
  ocr + '/worker.min.js',
)
for (const name of await readdir('node_modules/tesseract.js-core')) {
  if (name.endsWith('.wasm.js'))
    await copyFile('node_modules/tesseract.js-core/' + name, ocr + '/' + name)
}
const repo = 'onnx-community/swin-finetuned-food101-ONNX'
const revision = 'e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8'
const dir = 'public/models/' + repo
await mkdir(dir + '/onnx', { recursive: true })
for (const file of [
  'config.json',
  'preprocessor_config.json',
  'onnx/model_quantized.onnx',
]) {
  const local = dir + '/' + file
  if (await stat(local).catch(() => false)) continue
  const r = await fetch(
    'https://huggingface.co/' + repo + '/resolve/' + revision + '/' + file,
  )
  if (!r.ok) throw Error('Model download failed: ' + r.status)
  const bytes = Buffer.from(await r.arrayBuffer())
  console.log(file, bytes.length)
  await writeFile(local + '.part', bytes)
  await rename(local + '.part', local)
}
