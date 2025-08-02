//routes/authRoutes.js

const express = require("express");
const router = express.Router(); // Создаем новый роутер Express
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;

if (!JWT_SECRET || !REFRESH_TOKEN_SECRET) {
  console.error(
    "Ошибка: JWT_SECRET или REFRESH_TOKEN_SECRET не установлен в .env файле! (authRoutes)"
  );
  process.exit(1); // Завершаем процесс, если секретов нет
}

// Middleware для проверки JWT (можно вынести в отдельный файл middlewares/auth.js позже)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (token == null) {
    return res
      .status(401)
      .json({ message: "Требуется токен аутентификации (Unauthorized)." });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      // Это сообщение критически важно для фронтенд-интерцептора!
      return res
        .status(403)
        .json({ message: "Токен недействителен или просрочен (Forbidden)." });
    }
    req.user = user; // user содержит id, username из payload Access Token
    next();
  });
};

// Маршрут для регистрации пользователя
router.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ message: "Имя пользователя и пароль обязательны." });
  }

  try {
    const existingUser = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );
    if (existingUser.rows.length > 0) {
      return res
        .status(409)
        .json({ message: "Пользователь с таким именем уже существует." });
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // При регистрации is_active по умолчанию false согласно твоей схеме БД
    // refresh_token, device_uid, refresh_token_expires_at будут NULL
    const newUser = await pool.query(
      "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username, is_active",
      [username, passwordHash]
    );

    res.status(201).json({
      message: `Пользователь ${newUser.rows[0].username} успешно зарегистрирован! Аккаунт ожидает активации администратором.`,
      user: {
        id: newUser.rows[0].id,
        username: newUser.rows[0].username,
        is_active: newUser.rows[0].is_active,
      },
      // AccessToken и RefreshToken не выдаются при регистрации, только при логине
    });
  } catch (error) {
    console.error("Ошибка при регистрации пользователя:", error);
    res.status(500).json({
      message: "Ошибка сервера при регистрации.",
      error: error.message,
    });
  }
});

// Маршрут для входа пользователя
// Маршрут для входа пользователя
router.post("/login", async (req, res) => {
  const { username, password, deviceUid } = req.body; // <--- ИЗМЕНЕНО: получаем deviceUid

  if (!username || !password || !deviceUid) {
    // <--- ИЗМЕНЕНО: deviceUid теперь обязателен
    return res.status(400).json({
      message: "Имя пользователя, пароль и ID устройства обязательны.",
    });
  }

  try {
    // <--- ИЗМЕНЕНО: Выбираем также refresh_token и device_uid из users
    const userResult = await pool.query(
      "SELECT id, username, password_hash, is_active, refresh_token, device_uid FROM users WHERE username = $1",
      [username]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res
        .status(401)
        .json({ message: "Неверное имя пользователя или пароль." });
    }

    if (!user.is_active) {
      return res.status(403).json({
        message:
          "Ваш аккаунт неактивен. Пожалуйста, свяжитесь с администратором.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res
        .status(401)
        .json({ message: "Неверное имя пользователя или пароль." });
    }

    // --- НАЧАЛО ЛОГИКИ ОГРАНИЧЕНИЯ ОДНОГО УСТРОЙСТВА ---
    // Если у пользователя УЖЕ есть привязанный device_uid И он НЕ совпадает с текущим
    if (user.device_uid && user.device_uid !== deviceUid) {
      return res.status(403).json({
        message: "Этот аккаунт уже используется на другом устройстве.",
      });
    }
    // --- КОНЕЦ ЛОГИКИ ОГРАНИЧЕНИЯ ОДНОГО УСТРОЙСТВА ---

    // Создаем Access Token (короткоживущий)
    const accessTokenPayload = { id: user.id, username: user.username };
    const accessToken = jwt.sign(accessTokenPayload, JWT_SECRET, {
      expiresIn: "15m",
    }); // <--- ИЗМЕНЕНО: Короткое время жизни

    // Создаем Refresh Token (долгоживущий)
    const refreshTokenPayload = {
      id: user.id,
      username: user.username,
      deviceUid: deviceUid,
    }; // <--- ДОБАВЛЕНО: deviceUid в payload Refresh Token
    const refreshToken = jwt.sign(refreshTokenPayload, REFRESH_TOKEN_SECRET, {
      expiresIn: "7d",
    }); // <--- ДОБАВЛЕНО: Долгое время жизни

    // <--- ИЗМЕНЕНО: Обновляем refresh_token, device_uid и срок действия в таблице users
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 дней от текущего момента
    await pool.query(
      "UPDATE users SET refresh_token = $1, device_uid = $2, refresh_token_expires_at = $3 WHERE id = $4",
      [refreshToken, deviceUid, expiresAt, user.id]
    );

    res.status(200).json({
      message: "Вход успешно выполнен!",
      user: {
        id: user.id,
        username: user.username,
        is_active: user.is_active,
      },
      accessToken: accessToken,
      refreshToken: refreshToken, // <--- ДОБАВЛЕНО: Отправляем Refresh Token на фронтенд
    });
  } catch (error) {
    console.error("Ошибка при входе пользователя:", error);
    res.status(500).json({
      message: "Ошибка сервера при входе.",
      error: error.message,
    });
  }
});

router.post("/refresh-token", async (req, res) => {
  const { refreshToken, deviceUid } = req.body;

  if (!refreshToken || !deviceUid) {
    return res
      .status(400)
      .json({ message: "Refresh-токен и ID устройства обязательны." });
  }

  try {
    let decoded;
    try {
      // 1. Проверяем refresh-токен на валидность и срок действия
      decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
    } catch (err) {
      // Здесь мы НЕ делаем сброс токенов в БД.
      // Просто возвращаем 403 Forbidden, если токен невалиден/просрочен.
      return res
        .status(403)
        .json({ message: "Refresh-токен недействителен или просрочен." });
    }

    const userId = decoded.id;
    const username = decoded.username;

    // 2. Получаем данные пользователя из БД, включая refresh_token и device_uid
    const userResult = await pool.query(
      "SELECT refresh_token, device_uid, refresh_token_expires_at FROM users WHERE id = $1",
      [userId]
    );

    const userInDb = userResult.rows[0];

    // 3. Проверяем наличие пользователя, совпадение refresh_token и deviceUid
    if (
      !userInDb ||
      userInDb.refresh_token !== refreshToken ||
      userInDb.device_uid !== deviceUid
    ) {
      // --- ИЗМЕНЕНО: Удалили блок с pool.query для сброса токенов.
      // Просто возвращаем 403 Forbidden, если что-то не совпало.
      return res.status(403).json({
        message:
          "Неверный refresh-токен или устройство. Требуется повторный вход.",
      });
    }

    // 4. Если все проверки пройдены, выдаем новый Access Token и новый Refresh Token
    const newAccessTokenPayload = { id: userId, username: username };
    const newAccessToken = jwt.sign(newAccessTokenPayload, JWT_SECRET, {
      expiresIn: "15m",
    });

    const newRefreshTokenPayload = {
      id: userId,
      username: username,
      deviceUid: deviceUid,
    };
    const newRefreshToken = jwt.sign(
      newRefreshTokenPayload,
      REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // 5. Обновляем refresh_token и его срок действия в таблице users
    // Обрати внимание: device_uid ЗДЕСЬ НЕ ИЗМЕНЯЕТСЯ.
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await pool.query(
      "UPDATE users SET refresh_token = $1, refresh_token_expires_at = $2 WHERE id = $3",
      [newRefreshToken, newExpiresAt, userId]
    );

    res.status(200).json({
      message: "Токены успешно обновлены!",
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error("Ошибка при обновлении токена:", error);
    res.status(500).json({ message: "Ошибка сервера при обновлении токена." });
  }
});

// Защищенный маршрут для примера (использует Access Token)
router.get("/protected-route", authenticateToken, (req, res) => {
  res.status(200).json({
    message: `Привет, ${req.user.username}! Ты успешно получил доступ к защищенному маршруту.`,
    userId: req.user.id,
  });
});

module.exports = { router, authenticateToken }; // Экспортируем роутер и middleware
