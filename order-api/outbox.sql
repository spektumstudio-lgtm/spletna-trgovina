CREATE TABLE IF NOT EXISTS order_email (
  order_id TEXT NOT NULL REFERENCES orders(order_id),
  kind TEXT NOT NULL CHECK(kind IN ('customer','owner','dispatch')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','review')),
  attempts INTEGER NOT NULL DEFAULT 0,
  first_attempt_at INTEGER,
  next_attempt_at INTEGER NOT NULL DEFAULT 0,
  provider_id TEXT,
  PRIMARY KEY(order_id,kind)
);
CREATE INDEX IF NOT EXISTS order_email_due ON order_email(status,next_attempt_at);

CREATE TABLE IF NOT EXISTS order_sequence (
  id INTEGER PRIMARY KEY CHECK(id=1),
  value INTEGER NOT NULL
);
INSERT OR IGNORE INTO order_sequence(id,value)
  SELECT 1, coalesce(max(CAST(substr(order_id,5) AS INTEGER)),0)
  FROM orders WHERE order_id LIKE 'GDZ-%' AND substr(order_id,5) NOT GLOB '*[^0-9]*';

CREATE TRIGGER IF NOT EXISTS order_email_on_insert AFTER INSERT ON orders
BEGIN
  UPDATE order_sequence SET value=value+1 WHERE id=1;
  UPDATE orders SET order_id = (SELECT printf('GDZ-%03d',value) FROM order_sequence WHERE id=1)
    WHERE request_id=NEW.request_id;
  INSERT INTO order_email(order_id,kind)
    SELECT order_id,'customer' FROM orders WHERE request_id=NEW.request_id
    UNION ALL SELECT order_id,'owner' FROM orders WHERE request_id=NEW.request_id;
END;

CREATE TRIGGER IF NOT EXISTS order_email_on_dispatch AFTER UPDATE OF status ON orders
WHEN OLD.status<>'dispatched' AND NEW.status='dispatched'
BEGIN
  INSERT INTO order_email(order_id,kind) VALUES (NEW.order_id,'dispatch')
    ON CONFLICT(order_id,kind) DO NOTHING;
END;
