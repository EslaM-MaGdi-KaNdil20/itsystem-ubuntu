const pool = require('./database');

async function initInventory() {
  try {
    // Create categories table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name_ar VARCHAR(255) NOT NULL,
        name_en VARCHAR(255),
        description_ar TEXT,
        description_en TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Categories table created');

    // Create products table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        code VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        name_ar VARCHAR(255),
        description TEXT,
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        unit VARCHAR(50) DEFAULT '',
        unit_price DECIMAL(10, 2) DEFAULT 0,
        current_stock INTEGER DEFAULT 0,
        min_stock_alert INTEGER DEFAULT 10,
        image_url TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    // Add name_ar column if it doesn't exist (for existing tables)
    await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS name_ar VARCHAR(255)`);
    console.log('✅ Products table created');

    // Create stock_movements table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS stock_movements (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out')),
        quantity INTEGER NOT NULL,
        reason VARCHAR(255),
        notes TEXT,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Stock movements table created');

    console.log('✅ Inventory tables ready (no sample data seeded)');

  } catch (error) {
    console.error('❌ Error initializing inventory:', error);
  }
}

module.exports = initInventory;
