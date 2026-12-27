
-- INSIGHTFLOW DATABASE

CREATE TABLE IF NOT EXISTS business_accounts (
    id SERIAL PRIMARY KEY,
    business_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS account_members (
    id SERIAL PRIMARY KEY,
    account_id INTEGER REFERENCES business_accounts(id),
    user_id INTEGER REFERENCES app_users(id),
    role VARCHAR(30) DEFAULT 'member',
    UNIQUE(account_id, user_id)
);

CREATE TABLE IF NOT EXISTS customers (
    id SERIAL PRIMARY KEY,
    account_id INTEGER REFERENCES business_accounts(id),
    customer_name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    account_id INTEGER REFERENCES business_accounts(id),
    product_name VARCHAR(150) NOT NULL,
    price NUMERIC(12,2) NOT NULL DEFAULT 0,
    cost_price NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales (
    id SERIAL PRIMARY KEY,
    account_id INTEGER REFERENCES business_accounts(id),
    customer_id INTEGER REFERENCES customers(id),
    sale_date DATE NOT NULL,
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sale_items (
    id SERIAL PRIMARY KEY,
    sale_id INTEGER REFERENCES sales(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL,
    unit_cost NUMERIC(12,2) NOT NULL
);