let classifier:
  ((image: string) => Promise<{ label: string; score: number }[]>) | undefined
export async function classify(image: string, progress: (s: string) => void) {
  if (!classifier) {
    const { pipeline, env } = await import('@huggingface/transformers')
    env.allowRemoteModels = false
    env.allowLocalModels = true
    env.localModelPath = '/models/'
    if (env.backends.onnx.wasm) {
      env.backends.onnx.wasm.numThreads = 1
      env.backends.onnx.wasm.wasmPaths = location.origin + '/ocr/'
    }
    const model = await pipeline(
      'image-classification',
      'onnx-community/swin-finetuned-food101-ONNX',
      {
        device: 'wasm',
        dtype: 'q8',
        progress_callback: (event) => {
          if (event.status === 'progress' && event.file.endsWith('onnx'))
            progress('Loading food model · ' + Math.floor(event.progress) + '%')
        },
      },
    )
    classifier = async (url) =>
      (await model(url, { top_k: 3 })) as { label: string; score: number }[]
  }
  progress('Identifying this dish…')
  return classifier(image)
}
let reader: import('tesseract.js').Worker | undefined
export async function recognize(image: string, progress: (s: string) => void) {
  const { createWorker, OEM } = await import('tesseract.js')
  const base = location.origin + '/ocr/'
  reader ??= await createWorker(['eng', 'fra'], OEM.LSTM_ONLY, {
    workerPath: base + 'worker.min.js',
    corePath: base,
    langPath: base,
    logger: (msg) => {
      if (msg.status === 'recognizing text')
        progress(
          'Reading ingredients · ' + Math.round(msg.progress * 100) + '%',
        )
    },
  })
  const { data } = await reader.recognize(image)
  return { text: data.text, confidence: data.confidence }
}
