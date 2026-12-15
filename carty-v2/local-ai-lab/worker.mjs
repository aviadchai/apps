import { createLocalEngine } from './engine.mjs'
let engine
self.onmessage = async ({ data }) => {
  try {
    if (!engine) {
      let device = data.mode === 'qwen' ? 'webgpu' : 'wasm'
      try {
        engine = await createLocalEngine(undefined, device, data.mode)
      } catch (e) {
        if (device === 'wasm') throw e
        device = 'wasm'
        engine = await createLocalEngine(undefined, device, data.mode)
      }
      postMessage({ device })
    } else postMessage({ proposal: await engine.propose(data.input) })
  } catch {
    postMessage({ error: true })
  }
}
