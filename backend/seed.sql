insert into parking_lot (name, latitude, longitude)
values ('Demo parking', 42.8746, 74.5698);

insert into parking_spot (lot_id, label)
select currval(pg_get_serial_sequence('parking_lot', 'id')), 'A' || n
from generate_series(1, 5) n;