import { QueryTypes, Sequelize} from 'sequelize';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME!,
  process.env.DB_USER!,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    dialect: 'postgres',
    logging: false
  }
);

async function seedAdmin() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Check if admin already exists
    const [existingAdmin] = await sequelize.query(
      "SELECT * FROM users WHERE email = 'admin@example.com'",
      { type: QueryTypes.SELECT }
    );

    if (existingAdmin) {
      console.log('⚠️  Admin user already exists');
      return;
    }

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 12);
    const userId = require('uuid').v4();
    const now = new Date();

    await sequelize.query(
      `INSERT INTO users (id, name, email, password, role, is_active, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      {
        bind: [
          userId,
          'System Administrator',
          'admin@example.com',
          hashedPassword,
          'admin',
          true,
          now,
          now
        ]
      }
    );

    console.log('Admin user created successfully');

  } catch (error) {
    console.error('Error seeding admin:', error);
  } finally {
    await sequelize.close();
  }
}

seedAdmin();