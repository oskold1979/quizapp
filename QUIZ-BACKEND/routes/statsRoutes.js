const express = require("express");
const router = express.Router();
const pool = require("../config/db"); // Импортируем пул базы данных

// Маршрут для сохранения ответа пользователя на вопрос
// Ожидает: { questionId: 1, answeredCorrectly: true }
router.post("/answer", async (req, res) => {
  // req.user.id доступен благодаря authenticateToken middleware
  const userId = req.user.id;
  const { questionId, answeredCorrectly } = req.body;

  // Проверка входных данных
  if (!questionId || typeof answeredCorrectly !== "boolean") {
    return res
      .status(400)
      .json({
        message: "Неверные данные: questionId и answeredCorrectly обязательны.",
      });
  }

  try {
    // Получаем topic_id вопроса, чтобы связать ответ с темой для статистики
    const questionResult = await pool.query(
      "SELECT topic_id FROM questions WHERE id = $1",
      [questionId]
    );
    if (questionResult.rows.length === 0) {
      return res.status(404).json({ message: "Вопрос не найден." });
    }
    const topicId = questionResult.rows[0].topic_id;

    // Сохраняем статистику ответа
    await pool.query(
      "INSERT INTO user_answers_stats (user_id, question_id, answered_correctly) VALUES ($1, $2, $3)",
      [userId, questionId, answeredCorrectly]
    );

    res
      .status(201)
      .json({
        message: "Ответ пользователя успешно сохранен.",
        topicId: topicId,
      });
  } catch (error) {
    console.error("Ошибка при сохранении ответа пользователя:", error);
    res.status(500).json({
      message: "Ошибка сервера при сохранении ответа.",
      error: error.message,
    });
  }
});

// Маршрут для получения общей статистики пользователя
router.get("/summary", async (req, res) => {
  const userId = req.user.id;

  try {
    // Общее количество отвеченных вопросов
    const totalAnswered = await pool.query(
      "SELECT COUNT(*) AS total_count FROM user_answers_stats WHERE user_id = $1",
      [userId]
    );

    // Количество правильных ответов
    const correctAnswers = await pool.query(
      "SELECT COUNT(*) AS correct_count FROM user_answers_stats WHERE user_id = $1 AND answered_correctly = TRUE",
      [userId]
    );

    // Количество изученных тем (тем, по которым есть хотя бы один ответ)
    const studiedTopics = await pool.query(
      `SELECT COUNT(DISTINCT q.topic_id) AS topics_count
             FROM user_answers_stats uas
             JOIN questions q ON uas.question_id = q.id
             WHERE uas.user_id = $1`,
      [userId]
    );

    res.status(200).json({
      totalAnsweredQuestions: parseInt(totalAnswered.rows[0].total_count || 0),
      correctAnswers: parseInt(correctAnswers.rows[0].correct_count || 0),
      incorrectAnswers:
        parseInt(totalAnswered.rows[0].total_count || 0) -
        parseInt(correctAnswers.rows[0].correct_count || 0),
      studiedTopicsCount: parseInt(studiedTopics.rows[0].topics_count || 0),
    });
  } catch (error) {
    console.error("Ошибка при получении общей статистики пользователя:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении общей статистики.",
      error: error.message,
    });
  }
});

// Маршрут для получения статистики ошибок по темам
router.get("/errors-by-topic", async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `
            SELECT
                t.id AS topic_id,
                t.name_it AS topic_name_it,
                t.name_ru AS topic_name_ru,
                COUNT(uas.id) AS total_questions_in_topic,
                COUNT(CASE WHEN uas.answered_correctly = FALSE THEN 1 ELSE NULL END) AS incorrect_answers_in_topic
            FROM user_answers_stats uas
            JOIN questions q ON uas.question_id = q.id
            JOIN topics t ON q.topic_id = t.id
            WHERE uas.user_id = $1
            GROUP BY t.id, t.name_it, t.name_ru
            ORDER BY incorrect_answers_in_topic DESC;
        `,
      [userId]
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Ошибка при получении статистики ошибок по темам:", error);
    res.status(500).json({
      message: "Ошибка сервера при получении статистики ошибок по темам.",
      error: error.message,
    });
  }
});

module.exports = router;
