-- Run only in private authenticated D1 console; never expose publicly.
ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'received';
ALTER TABLE orders ADD COLUMN carrier TEXT;
ALTER TABLE orders ADD COLUMN tracking_number TEXT;
ALTER TABLE orders ADD COLUMN dispatched_at TEXT;
CREATE INDEX IF NOT EXISTS orders_status_created ON orders(status,created_at);
