"""spots_all.json → SQL: парковка и её места с id = spotId и центрами мест."""
import json
import sys

LOT_ID = 2
LOT_NAME = 'Демо: запись PKLot (UFPR04)'
LAT, LON = 42.8770, 74.6040          # точка на карте Бишкека для демо

spots = json.load(open(sys.argv[1], encoding='utf-8'))

print(f"insert into parking_lot (id, name, latitude, longitude) "
      f"values ({LOT_ID}, '{LOT_NAME}', {LAT}, {LON}) on conflict (id) do nothing;")

for s in spots:
    print(f"insert into parking_spot (id, lot_id, label, pos_x, pos_y) "
          f"values ({s['spotId']}, {LOT_ID}, '{s['label']}', {s['x']}, {s['y']}) "
          f"on conflict (id) do nothing;")

# id заданы вручную, поэтому сдвигаем счётчики, иначе следующая обычная вставка столкнётся с ними
print("select setval(pg_get_serial_sequence('parking_lot', 'id'), (select max(id) from parking_lot));")
print("select setval(pg_get_serial_sequence('parking_spot', 'id'), (select max(id) from parking_spot));")