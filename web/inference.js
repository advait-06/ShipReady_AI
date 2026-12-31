// Runs in a disposable worker. No source text is sent over the network.
importScripts("/web/model/runtime.js");
const root = self.location.origin + "/web/model/";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = {
  mjs: root + "engine.js",
  wasm: root + "engine.wasm",
};

function encode(text, vocab) {
  const ids = [101];
  for (const word of text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .match(/[a-z0-9]+|[^\sa-z0-9]/gu) || []) {
    let i = 0,
      parts = [];
    while (i < word.length) {
      let j = Math.min(i + 100, word.length),
        id;
      while (j > i) {
        const key = (i ? "##" : "") + word.slice(i, j);
        if (Object.hasOwn(vocab, key)) {
          id = vocab[key];
          break;
        }
        j--;
      }
      if (!id) {
        parts = [100];
        break;
      }
      parts.push(id);
      i = j;
    }
    ids.push(...parts);
    if (ids.length >= 95) break;
  }
  return [...ids.slice(0, 95), 102];
}
async function embed(session, vocab, texts) {
  const tokens = texts.map((t) => encode(t, vocab));
  const width = Math.max(...tokens.map((t) => t.length));
  const dims = [tokens.length, width];
  const ids = new BigInt64Array(width * tokens.length),
    mask = new BigInt64Array(ids.length);
  tokens.forEach((seq, i) =>
    seq.forEach((n, j) => {
      ids[i * width + j] = BigInt(n);
      mask[i * width + j] = 1n;
    }),
  );
  const feeds = {};
  for (const name of session.inputNames) {
    feeds[name] = new ort.Tensor(
      "int64",
      name === "input_ids"
        ? ids
        : name === "attention_mask"
          ? mask
          : new BigInt64Array(ids.length),
      dims,
    );
  }
  const result = await session.run(feeds);
  const hidden = result.last_hidden_state;
  const size = hidden.dims[2];
  return tokens.map((seq, i) => {
    const vec = new Float32Array(size);
    for (let j = 0; j < seq.length; j++)
      for (let k = 0; k < size; k++)
        vec[k] += hidden.data[(i * width + j) * size + k];
    const norm = Math.hypot(...vec);
    return vec.map((x) => x / norm);
  });
}
self.onmessage = async ({ data }) => {
  try {
    const vocab = (await (await fetch(root + "tokenizer.json")).json()).model
      .vocab;
    const session = await ort.InferenceSession.create(
      root + "model_quantized.onnx",
      { executionProviders: ["wasm"] },
    );
    const vectors = [];
    for (let i = 0; i < data.length; i += 4) {
      vectors.push(...(await embed(session, vocab, data.slice(i, i + 4))));
      postMessage({ progress: vectors.length, total: data.length });
    }
    const [goal, ...rest] = vectors;
    const scores = rest.map((v) =>
      v.reduce((sum, x, k) => sum + x * goal[k], 0),
    );
    postMessage({ scores });
  } catch {
    postMessage({ failed: true });
  }
};
