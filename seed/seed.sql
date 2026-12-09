-- Seed data for Naya Beauty (v1)

PRAGMA foreign_keys = ON;

-- Roles
INSERT INTO roles (id, name) VALUES (1, 'admin');
INSERT INTO roles (id, name) VALUES (2, 'cashier');

-- Users
INSERT INTO users (id, username, password_hash, full_name, role_id, is_active, created_at)
VALUES (1, 'admin', 'changeme', 'Demo Admin', 1, 1, datetime('now'));
INSERT INTO users (id, username, password_hash, full_name, role_id, is_active, created_at)
VALUES (2, 'cashier', 'changeme', 'Demo Cashier', 2, 1, datetime('now'));

-- Categories
INSERT INTO categories (id, name) VALUES (1, 'Hair');
INSERT INTO categories (id, name) VALUES (2, 'Skin Care');
INSERT INTO categories (id, name) VALUES (3, 'Cosmetics');
INSERT INTO categories (id, name) VALUES (4, 'Nails');
INSERT INTO categories (id, name) VALUES (5, 'Braids');
INSERT INTO categories (id, name) VALUES (6, 'Accessories');

-- Sample products
INSERT INTO products (id, name, sku, barcode, category_id, brand, description, unit, buying_price, selling_price, quantity, min_stock, supplier_id, is_active, created_at)
VALUES (1, 'Hair Food 250ml', 'HF250', '6164000000001', 1, 'NayaCo', 'Nourishing hair food', 'piece', 200, 350, 20, 5, NULL, 1, datetime('now'));
INSERT INTO products (id, name, sku, barcode, category_id, brand, description, unit, buying_price, selling_price, quantity, min_stock, supplier_id, is_active, created_at)
VALUES (2, 'Darling Braids No.1', 'DB1', '6164000000002', 5, 'Darling', 'Synthetic braids', 'piece', 80, 120, 50, 10, NULL, 1, datetime('now'));
INSERT INTO products (id, name, sku, barcode, category_id, brand, description, unit, buying_price, selling_price, quantity, min_stock, supplier_id, is_active, created_at)
VALUES (3, 'Nail Polish', 'NP01', '6164000000003', 4, 'Glam', 'Long-lasting nail polish', 'piece', 150, 300, 15, 5, NULL, 1, datetime('now'));
