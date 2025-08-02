//server.js
// Загружаем переменные окружения из .env файла
require("dotenv").config();

// Импортируем необходимые библиотеки
const express = require("express");
const cors = require("cors");

// Импортируем роутеры и middleware
const {
  router: authRoutes,
  authenticateToken,
} = require("./routes/authRoutes");
const questionRoutes = require("./routes/questionRoutes");
const theoryRoutes = require("./routes/theoryRoutes");
const statsRoutes = require("./routes/statsRoutes");
const adminRoutes = require("./routes/adminRoutes"); // <-- Новое: Импортируем роутер для админа

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;

// Проверка наличия JWT_SECRET
if (!JWT_SECRET || !REFRESH_TOKEN_SECRET) {
  // <--- ИЗМЕНЕНО: Добавлена проверка на REFRESH_TOKEN_SECRET
  console.error(
    "Ошибка: JWT_SECRET или REFRESH_TOKEN_SECRET не установлен в .env файле!"
  );
  process.exit(1);
}

// Middleware
app.use(cors());
app.use(express.json());

// --- Основные маршруты ---

app.get("/", (req, res) => {
  res.send('API для приложения "Тренировка ответов" запущен!');
});

app.get("/test-db", async (req, res) => {
  const pool = require("./config/db");
  try {
    const client = await pool.connect();
    const result = await client.query("SELECT NOW()");
    client.release();
    res.status(200).json({
      message: "Успешное подключение к базе данных!",
      currentTime: result.rows[0].now,
    });
  } catch (error) {
    console.error("Ошибка подключения к базе данных:", error);
    res.status(500).json({
      message: "Ошибка подключения к базе данных",
      error: error.message,
    });
  }
});

// --- Подключение роутеров ---
app.use("/auth", authRoutes);
// Все следующие маршруты будут защищены
app.use("/questions", authenticateToken, questionRoutes);
app.use("/theory", authenticateToken, theoryRoutes);
app.use("/stats", authenticateToken, statsRoutes);
app.use("/admin", authenticateToken, adminRoutes); // <-- Новое: Защищаем и подключаем роутер админа

// Запускаем сервер
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
  console.log(`Доступен по адресу: http://localhost:${PORT}`);
});
