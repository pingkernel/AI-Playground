#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""教学数据自动门禁:校验 docs/DATA-temperature/attention/token.md;三份数据由不同代理并行写,"列求和=100、矩阵行归一、切分一致"人工核对易漏,合并前跑一次拦截。
运行示例(仓库根目录):python3 scripts/verify-data.py [--dump-json:导出温度概率表 JSON 到 stdout,供批 B node 对账 temperature.js,防 JS 常量与 DATA 漂移]
退出码:任一 FAIL→1;全过(含 SKIP)→0。SKIP 不算失败:文件未就绪是渐进交付常态,写错才是门禁该拦的。格式约定(写数据代理请对齐):
  [temperature] `## 场景 N` 段内:logits 表(表头含 候选|logits)+ 概率表(表头 T=0.2/T=1.0/T=1.8);「求和」行会被跳过重算,不采信自报的和。
  [attention] 每句 `### 例句…` + N×N 矩阵:表头首列「词」+N token,数据行首列=查询词,其后两位小数,行和 ≈1.00±0.02。[token] 每条 `### 例句…` 下:`- 原句:…` 与 `- 切分预期:块/块/…`(块内不得含「/」)。
"""
import json, os, re, sys

RESULTS = []  # (组, 检查项, True/False/None=SKIP, 说明)

def check(group, name, ok, detail=""): RESULTS.append((group, name, ok, detail))  # ok=None=SKIP,不计失败

def read(path): return open(path, encoding="utf-8").read()

def is_sep(cells): return all(re.fullmatch(r":?-{2,}:?", c) for c in cells)  # markdown 表头分隔行

def parse_tables(text):
    """提取全部 markdown 表格为 [(表头, 数据行)]。为什么手写:只依赖标准库,任何机器能跑。"""
    tables, rows = [], []
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("|") and s.endswith("|"):
            cells = [c.strip() for c in s.strip("|").split("|")]
            if is_sep(cells): continue  # 分隔行跳过且不 flush(否则会把表头清掉)
            rows.append(cells); continue
        if len(rows) >= 2: tables.append((rows[0], rows[1:]))
        rows = []
    if len(rows) >= 2: tables.append((rows[0], rows[1:]))
    return tables

def parse_temperature(path):
    """解析场景段 → [(prompt, [logits], {T: [百分比]}, 段文本),缺表产出 (标题, None, None, 段) 交由校验报 FAIL];单一解析源:校验与 --dump-json 同源,防"验 A 吃 B"。"""
    out = []
    if not os.path.exists(path): return out
    for seg in (s for s in re.split(r"^## ", read(path), flags=re.M) if s.startswith("场景")):
        tabs = parse_tables(seg)
        lt = next((t for t in tabs if len(t[0]) > 1 and t[0][1] == "logits"), None); pt = next((t for t in tabs if len(t[0]) > 3 and t[0][1:4] == ["T=0.2", "T=1.0", "T=1.8"]), None)
        t0 = seg.splitlines()[0].strip()
        if not (lt and pt): out.append((t0, None, None, seg)); continue
        pr = [r for r in pt[1] if "求和" not in r[0]]; probs = {t: [round(float(r[i]), 1) for r in pr] for i, t in ((1, "0.2"), (2, "1.0"), (3, "1.8"))}  # 「求和」行跳过:列和由脚本重算
        out.append((re.search(r"「(.+)」", t0).group(1), [float(r[1]) for r in lt[1]], probs, seg))
    return out

def verify_temperature(path):
    g = "temperature"
    scenes = parse_temperature(path)
    if not scenes: return check(g, "文件", None, "跳过")
    check(g, "场景数=3", len(scenes) == 3, f"实际 {len(scenes)}")
    for name, lv, probs, seg in scenes:
        if probs is None: check(g, name, False, "缺 logits 表或概率表"); continue
        check(g, name + "·logits范围", all(-3.0 <= v <= 4.5 for v in lv), f"区间 [{min(lv)}, {max(lv)}]")
        check(g, name + "·第一候选最大", lv[0] == max(lv), f"首={lv[0]} 最大={max(lv)}")
        sums = [round(sum(probs[t]), 1) for t in ("0.2", "1.0", "1.8")]
        check(g, name + "·概率列求和", len(probs["0.2"]) == len(lv) and all(abs(s - 100.0) <= 0.05 for s in sums), f"{sums},候选 {len(probs['0.2'])}/{len(lv)}")
        sb = re.search(r"### 预写输出样本(.*)", seg, flags=re.S); s = sb.group(1) if sb else ""
        ns, note = len(re.findall(r"^\d+\. ", s, flags=re.M)), "预写演示" in s or "非实时模型" in s
        check(g, name + "·预写样本与标注", ns >= 2 and note, f"样本 {ns} 条,标注 {'有' if note else '缺'}")  # 防删诚实标注

def dump_json(path): print(json.dumps({p: pr for p, _, pr, _s in parse_temperature(path) if pr}, ensure_ascii=False, indent=2))

def verify_attention(path):
    g = "attention"
    if not os.path.exists(path): return check(g, "文件", None, "跳过:另一代理尚未就绪")
    lines = read(path).splitlines(); heads = [i for i, l in enumerate(lines) if l.startswith("### 例句")]; n_all = 0
    for hi, start in enumerate(heads):
        end = heads[hi + 1] if hi + 1 < len(heads) else len(lines); title = lines[start].lstrip("# ").strip(); rows = []
        for ln in range(start + 1, end):  # 只收本句表格行;ln 为 1 基文件行号,报错可直达现场
            s = lines[ln].strip(); cells = [c.strip() for c in s.strip("|").split("|")] if s.startswith("|") and s.endswith("|") else []
            if cells and not is_sep(cells): rows.append((ln + 1, cells))
        bad, info = [], []
        if not rows: bad.append(f"行{start + 2}起没找到矩阵表")
        else:
            hln, head = rows[0]; rest = rows[1:]; n = len(head) - 1  # 首列=查询词,其余 N 列才是 token
            if head[0] != "词": bad.append(f"行{hln}表头首列={head[0]!r}≠「词」")
            elif n <= 0 or len(rest) != n: bad.append(f"行{hln}形状不符:表头 {n} token 列 vs 数据 {len(rest)} 行" + (f"(行{rest[0][0]}–{rest[-1][0]})" if rest else ""))
            else:
                for i, (ln, r) in enumerate(rest):
                    if len(r) != n + 1: bad.append(f"行{ln}列数 {len(r)}≠{n + 1}"); continue
                    try: vals = [float(x) for x in r[1:]]
                    except ValueError: bad.append(f"行{ln}含非数值"); continue
                    if abs((sv := round(sum(vals), 2)) - 1.00) > 0.02: bad.append(f"行{ln}({r[0]})求和 {sv:.2f}")
                    mx, mp = max(vals), vals.index(max(vals))
                    info.append(f"行{ln}对角={vals[i]:.2f} 最大={mx:.2f}@({r[0]}→{head[1 + mp]})")  # 对角/最大只打印不判分:高对角正常
        n_all += 1; check(g, title + "·矩阵校验", not bad, "; ".join(bad) if bad else " | ".join(info))
    check(g, "矩阵句数>0", n_all > 0, f"共 {n_all} 句")

def tokenize(s):
    """本站演示切分算法(契约,两边同步):空格丢弃;ZWJ/FE0F 并入前块,ZWJ 连同其后紧邻字符一起粘(👨‍👩‍👧 整体一块),FE0F 只修饰前块;汉字段贪心 3、段剩 4 切 2+2;英文/数字贪心 4 字符余数自成末块;标点独立;句首胶水防御独立成块。⚠️ 实测 script.js 对 👨‍👩‍👧 输出 3 块与其注释不符(已上报)。"""
    out, i, n = [], 0, len(s)
    while i < n:
        c = s[i]
        if c == " ": i += 1; continue  # 空格不产生块,直接丢弃(与 script.js 实测一致)
        if c in "\u200d\ufe0f":  # 胶水并入前块:ZWJ 连同其后紧邻字符一起粘;句首契约不出现,防御独立成块
            g = 1 if out and c == "\u200d" and i + 1 < n else 0
            if out: out[-1] += s[i:i + 1 + g]
            else: out.append(c)
            i += 1 + g; continue
        if "\u4e00" <= c <= "\u9fff":
            j = i
            while j < n and "\u4e00" <= s[j] <= "\u9fff":
                j += 1
        elif c.isascii() and c.isalnum():
            j = i
            while j < n and s[j].isascii() and s[j].isalnum():
                j += 1
        else:
            j = i + 1  # 标点独立成块
        seg, k = s[i:j], 0
        while k < len(seg):
            take = (2 if len(seg) - k == 4 else min(3, len(seg) - k)) if "\u4e00" <= seg[0] <= "\u9fff" else min(4, len(seg) - k)
            out.append(seg[k:k + take])
            k += take
        i = j
    return out

def verify_token(path):
    g = "token"
    if not os.path.exists(path): return check(g, "文件", None, "跳过:尚未就绪")
    total = 0
    for b in re.split(r"^### ", read(path), flags=re.M):
        if not b.startswith("例句"): continue
        title = b.splitlines()[0].strip(); mo = re.search(r"原句\s*[：:]\s*`?([^`\n]+?)`?\s*$", b, flags=re.M); me = re.search(r"切分预期\s*[：:]\s*`?([^`\n]+?)`?\s*$", b, flags=re.M)
        if not mo or not me:
            check(g, title, False, "缺「原句」或「切分预期」行")
            continue
        expect, got, total = [x.strip() for x in me.group(1).split("/")], tokenize(mo.group(1).strip()), total + 1
        check(g, title + "·切分一致", got == expect, f"{len(got)} 块全部一致" if got == expect else f"预期 {expect} 实算 {got}")
    check(g, "例句数>0", total > 0, f"共 {total} 条")

def main():
    docs = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs")); temp = os.path.join(docs, "DATA-temperature.md")
    if "--dump-json" in sys.argv: dump_json(temp); return
    for fn in (verify_temperature, verify_attention, verify_token): fn(os.path.join(docs, "DATA-" + fn.__name__[7:] + ".md"))
    print(f"教学数据门禁 · docs={docs}\n" + "-" * 72)
    for g, name, ok, detail in RESULTS: print(f"  [{g:<11}] {name}  { {True: '✓', False: '✗', None: 'SKIP'}[ok] }  {detail}")
    np, nf, ns = (sum(1 for r in RESULTS if r[2] is v) for v in (True, False, None))
    print("-" * 72 + f"\n结果: {np} PASS / {nf} FAIL / {ns} SKIP → 退出码 {1 if nf else 0}"); sys.exit(1 if nf else 0)

if __name__ == "__main__": main()
