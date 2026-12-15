"""Install verified static assets. Requires Python 3.11+. Never reads shopping lists."""
import argparse, hashlib, json, pathlib, shutil, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE / "runtime"
SOURCES = {
    "qwen": "onnx-community/Qwen3-0.6B-ONNX/resolve/79346d370dfae34801d26993fda9ae2372900fd0/",
    "e5": "Xenova/multilingual-e5-small/resolve/761b726dd34fb83930e26aab4e9ac3899aa1fa78/",
}

def valid(path, expected):
    if not path.is_file():
        return False
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest() == expected

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--cpu", action="store_true", help="Include the additional Node Q4 benchmark model")
    parser.add_argument("--lite", action="store_true", help="Only E5 and browser runtime")
    parser.add_argument("--runtime-dist", type=pathlib.Path, default=HERE / "node_modules/@huggingface/transformers/dist")
    args = parser.parse_args()
    size = 0
    for name, expected in json.loads((HERE / "hashes.json").read_text()).items():
        if (args.lite and name.startswith("qwen/")) or (not args.cpu and name.endswith("_q4.onnx")):
            continue
        dest = ROOT / name
        if not valid(dest, expected):
            if not args.download:
                raise SystemExit("Missing or invalid asset: " + name)
            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp = dest.with_suffix(dest.suffix + ".part")
            if "/" in name:
                model, suffix = name.split("/", 1)
                url = "https://huggingface.co/" + SOURCES[model] + suffix
                with urllib.request.urlopen(url, timeout=180) as src, tmp.open("wb") as out:
                    shutil.copyfileobj(src, out, 1024 * 1024)
            else:
                shutil.copyfile(args.runtime_dist / name, tmp)
            if not valid(tmp, expected):
                raise SystemExit("SHA256 mismatch: " + name)
            tmp.replace(dest)
        size += dest.stat().st_size
    print("Verified bytes:", size)

if __name__ == "__main__":
    main()
