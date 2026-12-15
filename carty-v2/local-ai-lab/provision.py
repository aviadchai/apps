#!/usr/bin/env python3
"""Explicit public artifact download. Does not access user lists or hosted inference."""
import argparse, hashlib, json, pathlib, urllib.request, shutil
ROOT=pathlib.Path(__file__).resolve().parent/"assets"
MODEL="onnx-community/Qwen3-0.6B-ONNX"
REV="b1ece21c06dfce3839272e86b7fa12a985d97a7a"
FILES=["config.json","generation_config.json","tokenizer.json","tokenizer_config.json","special_tokens_map.json","chat_template.jinja","onnx/model_q4f16.onnx"]
def get(url,dest):
    dest.parent.mkdir(parents=True,exist_ok=True)
    tmp=dest.with_suffix(dest.suffix+".part")
    digest=hashlib.sha256()
    with urllib.request.urlopen(url,timeout=120) as response,tmp.open("wb") as out:
        while True:
            b=response.read(1024*1024)
            if not b:break
            digest.update(b);out.write(b)
    tmp.replace(dest)
    return {"path":str(dest.relative_to(ROOT)),"bytes":dest.stat().st_size,"sha256":digest.hexdigest(),"source":url}
def main():
    p=argparse.ArgumentParser();p.add_argument("--download",action="store_true");p.add_argument("--runtime-dist",type=pathlib.Path,required=True);a=p.parse_args()
    if not a.download:p.error("Pass --download explicitly to download the public model files")
    if not (a.runtime_dist/"transformers.web.js").is_file():p.error("Expected browser bundle transformers.web.js is missing")
    records=[get("https://huggingface.co/"+MODEL+"/resolve/"+REV+"/"+f,ROOT/"models"/MODEL/f) for f in FILES]
    runtime=ROOT/"runtime";runtime.mkdir(parents=True,exist_ok=True)
    for f in a.runtime_dist.iterdir():
        if f.is_file() and f.suffix in [".js",".mjs",".wasm"]:shutil.copy2(f,runtime/f.name)
    (ROOT/"manifest.json").write_text(json.dumps(records,indent=2),encoding="utf8")
    print("Model bytes:",sum(x["bytes"] for x in records))
if __name__=="__main__":main()
