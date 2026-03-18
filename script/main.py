import sys
import time
import json

if __name__ == "__main__":
    # 读取所有来自 Rust 标准输入的数据，直到遇到 EOF
    read_str = sys.stdin.read()
    data = json.loads(read_str)
    path = data["path"]
    cfg = data["data"]

    # 打印出来 (end="" 是为了防止 print 额外追加一个多余的换行符)
    print(json.dumps(cfg["inputConfig"],ensure_ascii=False), end="", flush=True)
