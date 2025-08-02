// src/api/quizApi.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ВНИМАНИЕ: Замени этот IP-адрес на IP-адрес твоего компьютера в локальной сети!
// Или используй localhost, если ты запускаешь приложение на эмуляторе,
// который находится на том же компьютере, что и сервер Node.js.
// Если ты запускаешь на реальном телефоне, localhost не будет работать.
// Узнать свой IP в локальной сети: 'ipconfig' в Windows, 'ifconfig' или 'ip a' в Linux/macOS.
const BASE_URL = "http://localhost:3000"; // Используй порт 3000, который мы настроили

const quizApi = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Переменная для предотвращения многократных запросов на обновление токена
let isRefreshing = false;
let failedQueue = [];

// Функция для обработки очереди неудачных запросов
const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Перехватчик для добавления токена авторизации к каждому запросу (ОСТАВЛЯЕМ БЕЗ ИЗМЕНЕНИЙ)
quizApi.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("userToken"); // Это наш Access Token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// --- НОВЫЙ ИЛИ ЗНАЧИТЕЛЬНО ИЗМЕНЕННЫЙ ПЕРЕХВАТЧИК ОТВЕТОВ ДЛЯ ОБНОВЛЕНИЯ ТОКЕНА ---
quizApi.interceptors.response.use(
  (response) => response, // Если ответ успешный, просто возвращаем его
  async (error) => {
    const originalRequest = error.config;

    // Проверяем, что это ошибка авторизации (401 или 403 с конкретным сообщением)
    // И что это не запрос на логин/регистрацию (чтобы не зациклиться)
    // И что мы еще не пытались повторить этот запрос
    if (
      (error.response?.status === 401 || error.response?.status === 403) && // Убедимся, что error.response существует
      error.response?.data?.message ===
        "Токен недействителен или просрочен (Forbidden)." &&
      !originalRequest._retry && // Проверяем, не был ли запрос уже повторен
      originalRequest.url !== "/auth/login" && // Исключаем запрос на логин
      originalRequest.url !== "/auth/register" && // Исключаем запрос на регистрацию
      originalRequest.url !== "/auth/refresh-token" // Исключаем запрос на обновление токена
    ) {
      originalRequest._retry = true; // Помечаем запрос как повторенный

      if (isRefreshing) {
        // Если уже идет процесс обновления, добавляем запрос в очередь
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return quizApi(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      isRefreshing = true; // Устанавливаем флаг, что обновление токена в процессе

      try {
        const refreshToken = await AsyncStorage.getItem("refreshToken");
        const deviceUid = await AsyncStorage.getItem("deviceUid");

        if (refreshToken && deviceUid) {
          console.log(
            "quizApi: Попытка обновить Access Token с Refresh Token и Device UID."
          );
          const response = await axios.post(`${BASE_URL}/auth/refresh-token`, {
            refreshToken,
            deviceUid, // Отправляем Device UID при обновлении токена
          });

          const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
            response.data;

          console.log("quizApi: Токены успешно обновлены.");

          // Сохраняем новые токены в AsyncStorage
          await AsyncStorage.setItem("userToken", newAccessToken);
          await AsyncStorage.setItem(
            "refreshToken",
            newRefreshToken || refreshToken
          ); // Обновляем Refresh Token, если сервер выдал новый

          // Обновляем заголовок авторизации для всех будущих запросов Axios
          quizApi.setAuthToken(newAccessToken);

          // Обрабатываем все запросы, которые ждали обновления токена
          processQueue(null, newAccessToken);

          // Повторяем оригинальный запрос с новым Access Token
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return quizApi(originalRequest); // Повторяем запрос через наш axios-инстанс
        } else {
          // Нет Refresh Token или Device UID, значит, пользователь должен залогиниться заново
          console.warn(
            "quizApi: Refresh Token или Device UID отсутствуют. Требуется повторный вход."
          );
          // Здесь важно вызвать signOut из AuthContext, но прямой импорт вызовет циклическую зависимость.
          // Лучший способ - использовать событие или глобальный навигационный сервис.
          // Пока что просто очистим токены и отклоним запрос.
          await AsyncStorage.removeItem("userToken");
          await AsyncStorage.removeItem("refreshToken");
          await AsyncStorage.removeItem("username");
          quizApi.setAuthToken(null);
          processQueue(new Error("Refresh Token отсутствует.")); // Отклоняем ожидающие запросы
          // В реальном приложении здесь должен быть механизм для перенаправления пользователя на экран логина
          // Например: import * as RootNavigation from '../navigation/RootNavigation'; RootNavigation.navigate('Login');
          return Promise.reject(error); // Отклоняем исходную ошибку
        }
      } catch (refreshError) {
        console.error(
          "quizApi: Ошибка обновления токена:",
          refreshError.response?.data || refreshError.message
        );
        // Если обновление токена не удалось (например, Refresh Token недействителен/просрочен/неверный deviceUid)
        // Нужно удалить все токены и перенаправить пользователя на экран логина
        await AsyncStorage.removeItem("userToken");
        await AsyncStorage.removeItem("refreshToken");
        await AsyncStorage.removeItem("username");
        quizApi.setAuthToken(null);
        processQueue(refreshError); // Отклоняем ожидающие запросы
        // Здесь также должен быть механизм для перенаправления пользователя на экран логина
        return Promise.reject(error); // Отклоняем исходную ошибку
      } finally {
        isRefreshing = false; // Снимаем флаг обновления токена
      }
    }
    // Для всех других ошибок или если токен не удалось обновить, отклоняем Promise
    return Promise.reject(error);
  }
);

// Функция для установки токена вручную (после логина) - ОСТАВЛЯЕМ БЕЗ ИЗМЕНЕНИЙ
quizApi.setAuthToken = (token) => {
  if (token) {
    quizApi.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete quizApi.defaults.headers.common["Authorization"];
  }
};

export default quizApi;
