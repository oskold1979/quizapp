//config/db.js

const { Pool } = require("pg");

// Конфигурация подключения к базе данных
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

module.exports = pool; // Экспортируем пул для использования в других файлах
