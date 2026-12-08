"""Build city-level paid-order aggregates from the private 旺店通 export files.

Usage: python tools/build-regional-sales.py --source 2026-09 2026-10 old.xlsx
       --source 2026-11 2026-11 nov.xls --source 2026-12 2026-12 dec.xls
Run after the cockpit data import. Each payment month belongs to exactly one
source. The order-level multiset must match the published payment snapshot.
"""
import argparse
import json
import os
import tempfile
from collections import Counter, defaultdict
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MONEY = Decimal("0.01")
MUNICIPALITIES = {"北京市", "天津市", "上海市", "重庆市", "香港特别行政区", "澳门特别行政区"}


def cents(value):
    return int(Decimal(str(value)).quantize(MONEY, rounding=ROUND_HALF_UP) * 100)


def read_rows(filename):
    if filename.suffix.lower() == ".xls":
        import xlrd
        book = xlrd.open_workbook(filename, on_demand=True)
        try:
            sheet = book.sheet_by_index(0)
            yield from (sheet.row_values(i) for i in range(sheet.nrows))
        finally:
            book.release_resources()
    else:
        import openpyxl
        book = openpyxl.load_workbook(filename, data_only=True, read_only=True)
        try:
            yield from book.active.values
        finally:
            book.close()


def region_lookup(atlas):
    provinces, cities = {}, {}
    for p in atlas["provinces"]:
        provinces[p["name"]] = p["id"]
        for tail in ("特别行政区", "维吾尔自治区", "壮族自治区", "回族自治区", "自治区", "省", "市"):
            if p["name"].endswith(tail):
                provinces[p["name"][:-len(tail)]] = p["id"]
    for code, pid, name, *_ in atlas["cities"]:
        cities[pid, name] = code
    return provinces, cities


def read_source(path, start, end, stores, areas):
    columns = ["订单编号", "付款时间", "店铺", "订单类型", "订单支付金额", "收货地区"]
    provinces, cities = areas
    orders = {}
    rows = iter(read_rows(path))
    header = next(rows)
    fields = [header.index(name) for name in columns]
    for row in rows:
        order_id, stamp, shop, kind, paid, area = (row[i] for i in fields)
        if not str(order_id).startswith("JY"):
            continue
        date = str(stamp)[:10]
        if not start <= date[:7] <= end:
            continue
        parts = str(area or "").split()
        pid = provinces.get(parts[0], "") if parts else ""
        cid = ""
        if pid:
            if len(parts) > 1:
                cid = cities.get((pid, parts[1]), "")
                if not cid and parts[1] in {"省直辖县级行政区划", "自治区直辖县级行政区划"} and len(parts) > 2:
                    cid = cities.get((pid, parts[2]), "")
            if not cid and any(provinces.get(name) == pid for name in MUNICIPALITIES):
                cid = pid
        value = (date, stores[shop], kind, cents(paid), pid, cid)
        if order_id in orders and orders[order_id] != value:
            raise ValueError("同一订单的支付或省市信息冲突，须在私有明细中核对")
        orders[order_id] = value
    return orders


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", nargs=3, action="append", metavar=("首月", "末月", "文件"), required=True)
    args = parser.parse_args()
    dashboard = json.loads((ROOT / "data.json").read_text())
    current = json.loads((ROOT / "december-20261206.json").read_text())
    atlas = json.loads((ROOT / "assets/commerce-atlas.json").read_text())
    stores = dashboard["stores"]
    store_indexes = {s["name"]: i for i, s in enumerate(stores)}
    areas = region_lookup(atlas)
    by_id = {}
    spans = []
    for start, end, source in args.source:
        if start > end or any(start <= prev_end and prev_start <= end for prev_start, prev_end in spans):
            raise ValueError("每个付款月份只接受一份完整来源")
        spans.append((start, end))
        incoming = read_source(Path(source), start, end, store_indexes, areas)
        if by_id.keys() & incoming.keys():
            raise ValueError("跨来源发现重复订单，请先核对")
        by_id.update(incoming)
    expected = Counter((d, s, k, cents(v)) for d, s, k, v in dashboard["orders"] + current["orders"])
    actual = Counter(v[:4] for v in by_id.values())
    if expected != actual:
        raise ValueError(f"订单与驾驶舱不一致，缺少 {sum((expected-actual).values())} 项，多出 {sum((actual-expected).values())} 项")
    types = sorted({r[2] for r in by_id.values()})
    buckets = defaultdict(lambda: [0, 0])
    days = sorted({r[0] for r in by_id.values()})
    day_index = {d: i for i, d in enumerate(days)}
    for date, store, kind, amount, pid, cid in by_id.values():
        if amount < 0:
            raise ValueError("发现负支付，须单独确认冲减口径")
        if amount == 0:
            continue
        key = (day_index[date], store, types.index(kind), pid, cid)
        buckets[key][0] += 1
        buckets[key][1] += amount
    regions = sorted({(pid, cid) for _, _, _, pid, cid in buckets})
    region_index = {place: i for i, place in enumerate(regions)}
    data = dict(version=1, days=days, types=types, stores=stores, regions=regions,
                paymentGaps=current["meta"]["missingPaymentDates"],
                rows=[[d, s, k, region_index[pid, cid], count, amount]
                      for (d,s,k,pid,cid),(count,amount) in sorted(buckets.items())])
    target = ROOT / "assets/regional-sales.json"
    with tempfile.NamedTemporaryFile(mode="w", dir=target.parent, delete=False, encoding="utf8") as file:
        json.dump(data, file, ensure_ascii=False, separators=(",", ":"))
    os.chmod(file.name, 0o644)
    os.replace(file.name, target)
    print(f"校验 {len(by_id)} 笔 ERP 订单，导出 {len(buckets)} 个按日、店铺、业务和城市汇总的金额。")
    for month in sorted({d[:7] for d in days}):
        records=[r for r in by_id.values() if r[0][:7]==month and r[2]=="网店销售" and r[3]>0]
        print(month,len(records),round(sum(x[3] for x in records)/100,2),
              len({x[4] for x in records if x[4]}),len({x[5] for x in records if x[5]}),
              "未定位省/市",sum(not x[4] for x in records),sum(not x[5] for x in records))


if __name__ == "__main__":
    main()
