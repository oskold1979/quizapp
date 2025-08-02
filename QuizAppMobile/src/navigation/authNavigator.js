// src/navigation/AuthNavigator.js
import React, { useContext } from "react"; // Убедись, что useContext импортирован
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, View } from "react-native";

import LoginScreen from "../screens/loginScreen"; // Убедись в правильности пути и регистра
import HomeScreen from "../screens/homeScreen"; // Убедись в правильности пути и регистра
import QuizScreen from "../screens/quizScreen"; // Убедись в правильности пути и регистра
import RegisterScreen from "../screens/registerScreen"; // Убедись в правильности пути и регистра

import { AuthContext } from "../context/authContext"; // Убедись, что AuthContext импортирован как именованный

const AuthStack = createNativeStackNavigator();
const AppStack = createNativeStackNavigator();

const AuthNavigator = () => {
  const { userToken, isLoading, isAuthenticating } = useContext(AuthContext);

  console.log(
    `AuthNavigator Render: userToken: ${
      userToken ? "есть" : "нет"
    }, isLoading: ${isLoading}, isAuthenticating: ${isAuthenticating}` // Добавляем isAuthenticating в лог
  );

  if (isLoading || isAuthenticating) {
    console.log("AuthNavigator: Показываем индикатор загрузки");
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (userToken) {
    console.log("AuthNavigator: userToken есть, показываем AppStack");
    return (
      <AppStack.Navigator screenOptions={{ headerShown: false }}>
        <AppStack.Screen name="Home" component={HomeScreen} />
        <AppStack.Screen name="Quiz" component={QuizScreen} />
      </AppStack.Navigator>
    );
  }

  console.log("AuthNavigator: userToken нет, показываем AuthStack");
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
};

export default AuthNavigator;
