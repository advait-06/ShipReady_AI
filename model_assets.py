"""Fetch pinned, hash-checked model and runtime assets for self-hosting."""

import hashlib
import io
from pathlib import Path
import tarfile
import urllib.request

ROOT = Path("web/model")
BASE = "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/751bff37182d3f1213fa05d7196b954e230abad9/"
FILES = {
    "model_quantized.onnx": (
        BASE + "onnx/model_quantized.onnx",
        "afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1",
    ),
    "tokenizer.json": (
        BASE + "tokenizer.json",
        "da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0",
    ),
    "onnxruntime-web-1.20.1.tgz": (
        "https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.20.1.tgz",
        "0a38facf0672dfaaeaf352e8a9f44533732b60b4af93b9dd507fe7c2d2be437b",
    ),
}
RUNTIME = {
    "ort.wasm.min.js": "runtime.js",
    "ort-wasm-simd-threaded.mjs": "engine.js",
    "ort-wasm-simd-threaded.wasm": "engine.wasm",
}
ASSETS = [
    "model_quantized.onnx",
    "tokenizer.json",
    *RUNTIME.values(),
    "ORT-LICENSE.txt",
    "MODEL-LICENSE.txt",
    "NOTICE.txt",
]


def prepare(cache=Path(".model-cache")):
    cache.mkdir(exist_ok=True)
    for name, (url, expected) in FILES.items():
        path = cache / name
        if not path.exists():
            with urllib.request.urlopen(url, timeout=180) as response:
                data = response.read(30000000)
        else:
            data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError("Unexpected asset: " + name)
        if not path.exists():
            path.write_bytes(data)
        if name.endswith(".tgz"):
            with tarfile.open(fileobj=io.BytesIO(data)) as package:
                for member, out in RUNTIME.items():
                    (ROOT / out).write_bytes(
                        package.extractfile("package/dist/" + member).read()
                    )
        else:
            (ROOT / name).write_bytes(data)


if __name__ == "__main__":
    prepare()
