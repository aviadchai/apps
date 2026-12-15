# Carty V2 local inference prototype

Start from carty-v2/local-ai-lab with Node 24, Python 3.11+, Chrome and a clean test profile.

    npm ci
    python provision.py --download
    python provision.py
    python serve.py

The launcher serves an allowlist on 127.0.0.1:8739. It opens /carty-v2/index.html?localAI=qwen. Press the model button and wait for the checkmark. Use --lite for E5 alone or --no-browser for a server without a new tab. The ordinary URL preserves the original list engine. Model assets remain on disk. Offline use requires a running loopback server. The browser shell cache alone is insufficient. Close the terminal to stop serving. Data stays in that browser origin and is separate from production.

Three runtime files come from @huggingface/transformers 3.8.1. Provisioning verifies SHA256 for all binaries, configs and tokenizer files. Use --lite to omit Qwen or --cpu to add the separate 919 MB Q4 file for Node benchmarks. The browser uses Q4F16. Do not commit runtime/, model files, or test profiles.

## Behavior and limits

The existing engine handles short commands and list operations. For longer additions, a worker matches source spans to catalog entries and checks quantities, modifiers, duplicate names and budgets. Multilingual E5 compares normalized input to labeled intent examples. Optional Qwen3 produces a one-token add/skip decision after E5. Only exact A can pass. Product names come from indexed evidence. An unknown span, an ambiguous edit or a rejected correction stops the proposal. Approved batches use the existing list functions. The short-term reference remembers one recent item in the active list and is cleared on navigation. Do not rely on Qwen alone for negation. Explicit guards and review remain important.

E5 runs on WASM. Qwen attempts WebGPU before WASM. Browser memory and storage are substantial. iOS hardware has not been validated. There is no cloud inference or remote fallback. In localAI mode speech input requires on-device Hebrew recognition. For synthetic tests type the examples. Existing production lists are never needed.

## Reproduction

- node teacher.mjs --replay --candidate reconstructs a training pass, stores a local candidate set and retests the examples. This updates nearest-neighbor examples, not neural weights. Review the candidate before replacing examples.json.
- node teacher.mjs runs the development regression cases.
- node benchmark.mjs e5 runs the narrow 10k and 100k word suites. Without an argument it stubs acceptance to isolate the parser. node benchmark.mjs 6000 full uses the separate Q4 CPU model on the large suite.
- node broad.mjs 191201 runs a new, seeded, synthetic 25-department set. It measures E5 on every message and then runs the guarded proposal path. Gold names come from the same catalog, so this does not measure unseen product recall. The test uses synthetic templates and includes some unnatural combinations of item and quantity. Errors are stored under runtime/.
- node browser.mjs app e5 and node browser.mjs app qwen test add, cancel, spelling, list routing, context, price and budget in ephemeral Chrome profiles. node browser.mjs wasm tests the combined WASM path.
- node holdout.mjs compares E5 and E5 plus Qwen in Chrome. The fixed cases became regression cases after the first run. node offline.mjs runs the loopback server, checks persisted state after reload, and rejects any external HTTP request observed. Run each server test separately with port 8739 free.
- python -X utf8 import.py rebuilds a candidate Wikidata file via curl and SPARQL. Cached groups live under runtime/wikidata. Pass --refresh to refetch. Check for failed groups and manually review the new file before replacement. Entity classes can be noisy. The loader indexes normalized Hebrew and English aliases alongside a curated base and rejects conflicting external categories.

## Provenance

- https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX and https://huggingface.co/Qwen/Qwen3-0.6B (Apache-2.0)
- https://huggingface.co/Xenova/multilingual-e5-small and https://huggingface.co/intfloat/multilingual-e5-small (MIT)
- https://github.com/huggingface/transformers.js (Apache-2.0) and https://github.com/microsoft/onnxruntime (MIT)
- Wikidata structured labels under CC0, https://www.wikidata.org/wiki/Wikidata:Licensing. Each wikidata.json row retains its QID. catalog.json starts from the existing Carty examples with additions. Departments match the existing application.
