-- StockPilot initial PostgreSQL schema. Run against a new database.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  address TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS bins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  code VARCHAR(50) NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (warehouse_id, code), UNIQUE (id, warehouse_id)
);
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(100),
  unit VARCHAR(24) NOT NULL DEFAULT 'units',
  reorder_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  bin_id UUID NOT NULL,
  quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (bin_id, warehouse_id) REFERENCES bins(id, warehouse_id),
  UNIQUE (product_id, warehouse_id, bin_id)
);
CREATE TABLE IF NOT EXISTS stock_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code VARCHAR(50) NOT NULL UNIQUE,
  transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('RECEIPT','ISSUE','ADJUSTMENT','TRANSFER_IN','TRANSFER_OUT')),
  product_id UUID NOT NULL REFERENCES products(id),
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  from_warehouse_id UUID REFERENCES warehouses(id),
  from_bin_id UUID REFERENCES bins(id),
  to_warehouse_id UUID REFERENCES warehouses(id),
  to_bin_id UUID REFERENCES bins(id),
  reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((transaction_type IN ('RECEIPT','TRANSFER_IN') AND to_bin_id IS NOT NULL) OR (transaction_type IN ('ISSUE','TRANSFER_OUT') AND from_bin_id IS NOT NULL) OR transaction_type = 'ADJUSTMENT')
);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_bin ON inventory(bin_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON stock_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_product ON stock_transactions(product_id, created_at DESC);

-- Starter facility and bins only; no fictional product/stock records are inserted.
INSERT INTO warehouses (code, name) VALUES ('MAIN', 'Main warehouse') ON CONFLICT (code) DO NOTHING;
INSERT INTO bins (warehouse_id, code, description)
SELECT w.id, v.code, v.description FROM warehouses w
CROSS JOIN (VALUES ('A-01-01','Aisle A · Rack 01 · Shelf 01'), ('A-01-02','Aisle A · Rack 01 · Shelf 02'), ('B-01-01','Aisle B · Rack 01 · Shelf 01'), ('RECEIVING','Receiving area'), ('DISPATCH','Dispatch staging')) AS v(code, description)
WHERE w.code = 'MAIN' ON CONFLICT (warehouse_id, code) DO NOTHING;
