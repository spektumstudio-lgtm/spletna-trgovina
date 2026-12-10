import pathlib
import sqlite3

root = pathlib.Path(__file__).parent
db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for migration in ("schema.sql", "admin.sql", "outbox.sql"):
    db.executescript((root / migration).read_text())

insert = """INSERT INTO orders(request_id,order_id,payload,payload_hash)
VALUES (?,?,?,?) ON CONFLICT(request_id) DO NOTHING"""
db.execute(insert, ("first", "temp-1", "{}", "original"))
db.execute(insert, ("first", "temp-2", "{}", "different"))
db.execute(insert, ("second", "temp-3", "{}", "second"))
assert db.execute("SELECT order_id,payload_hash FROM orders ORDER BY order_id").fetchall() == [
    ("GDZ-001","original"), ("GDZ-002","second"),
]
assert db.execute("SELECT order_id,kind FROM order_email ORDER BY order_id,kind").fetchall() == [
    ("GDZ-001","customer"), ("GDZ-001","owner"), ("GDZ-002","customer"), ("GDZ-002","owner"),
]
db.execute("UPDATE orders SET status='dispatched' WHERE order_id='GDZ-001'")
db.execute("UPDATE orders SET status='dispatched' WHERE order_id='GDZ-001'")
assert db.execute("SELECT kind FROM order_email WHERE kind='dispatch'").fetchall() == [("dispatch",)]
