// src/screens/QuizScreen.styles.js
import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  loadingText: {
    fontSize: 20,
    color: "#555",
  },
  // НОВОЕ: Контейнер для заголовка и счетчика
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    alignItems: "center",
    marginBottom: 20, // Отступ от вопроса
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    flex: 1, // Занимает доступное пространство
    textAlign: "left", // Выравнивание слева
  },
  // НОВОЕ: Стиль для счетчика очков
  scoreCounter: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#007bff", // Синий цвет
    textAlign: "right", // Выравнивание справа
  },
  questionBox: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    marginBottom: 30, // Отступ от кнопок ответов
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  questionTextContainer: {
    fontSize: 22,
    fontWeight: "normal",
    textAlign: "center",
    color: "#333",
  },
  questionTextNormal: {
    fontSize: 22,
    fontWeight: "normal",
    color: "#333",
  },
  questionTextFullHint: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    color: "#333",
  },
  boldText: {
    fontWeight: "bold",
  },

  // НОВОЕ: Контейнер для кнопок ответа (чтобы они были рядом)
  answerButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-around", // Распределить равномерно
    width: "80%", // Уменьшить ширину, чтобы кнопки были ближе
    marginBottom: 30, // Отступ от кнопок подсказок
  },
  // НОВОЕ: Базовый стиль для круглой кнопки ответа
  answerCircleButton: {
    width: 80, // Диаметр круга
    height: 80, // Диаметр круга
    borderRadius: 40, // Половина ширины/высоты для круга
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff", // Белый фон
    borderWidth: 3, // Толщина контура
    marginHorizontal: 10, // Отступ между кнопками
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },
  // НОВОЕ: Текст внутри круглой кнопки
  answerCircleButtonText: {
    fontSize: 40, // Крупный шрифт для V/F
    fontWeight: "bold",
  },
  // НОВОЕ: Стили для кнопки "V"
  trueButton: {
    borderColor: "green",
  },
  trueButtonText: {
    color: "green",
  },
  // НОВОЕ: Стили для кнопки "F"
  falseButton: {
    borderColor: "red",
  },
  falseButtonText: {
    color: "red",
  },

  // НОВОЕ: Стили обратной связи (выбрано и правильно/неправильно)
  correctAnswerFeedback: {
    backgroundColor: "green", // Полностью зеленый фон
    borderColor: "green",
  },
  correctAnswerFeedbackText: {
    color: "#fff", // Белый текст
  },
  wrongAnswerFeedback: {
    backgroundColor: "red", // Полностью красный фон
    borderColor: "red",
  },
  wrongAnswerFeedbackText: {
    color: "#fff", // Белый текст
  },
  correctAnswerFeedbackOutline: {
    // Подсветка правильного ответа, если пользователь выбрал неправильный
    borderColor: "green",
    backgroundColor: "#e6ffe6", // Очень светлый зеленый фон
  },

  // Кнопки подсказок (перенесены вниз)
  hintButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 20, // Отступ от кнопок ответов
    paddingHorizontal: 10,
  },
  fullHintButton: {
    backgroundColor: "#6c757d",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 5,
    marginHorizontal: 5,
    flex: 1,
    alignItems: "center",
  },
  fullHintButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  briefHintButton: {
    backgroundColor: "#28a745",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 5,
    marginHorizontal: 5,
    flex: 1,
    alignItems: "center",
  },
  briefHintButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },

  // Старый scoreText и timerText удалены, так как теперь есть scoreCounter
  // и таймера у нас нет
});

export default styles;
