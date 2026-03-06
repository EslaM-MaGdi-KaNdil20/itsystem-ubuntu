const pool = require('./database');

const initVendors = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vendors (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        contact_person VARCHAR(255),
        email VARCHAR(255),
        phone VARCHAR(100),
        address TEXT,
        website VARCHAR(500),
        category VARCHAR(50) NOT NULL DEFAULT 'other',
        contract_start DATE,
        contract_end DATE,
        contract_value NUMERIC(12,2),
        payment_terms VARCHAR(100),
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT vendor_category_check CHECK (category IN ('hardware','software','services','networking','cloud','telecom','other')),
        CONSTRAINT vendor_status_check CHECK (status IN ('active','inactive','suspended'))
      );
    `);

    console.log('✅ Vendors table created/verified');
  } catch (error) {
    console.error('❌ Error initializing vendors table:', error);
  }
};

module.exports = initVendors;
