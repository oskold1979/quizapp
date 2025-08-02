// src/screens/HomeScreen.js
import React, { useContext } from "react";
import { View, Text, Button, ActivityIndicator } from "react-native"; // <-- Добавляем ActivityIndicator
import { AuthContext } from "../context/authContext";
import styles from "./home.Screen.styles";

const HomeScreen = ({ navigation }) => {
  const { username, signOut, isAuthenticating } = useContext(AuthContext); // <-- ИСПОЛЬЗУЕМ isAuthenticating

  const handleLogout = async () => {
    await signOut(); // signOut сам управляет isAuthenticating
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Добро пожаловать, {username}!</Text>
      <Text style={styles.subtitle}>Что будем тренировать сегодня?</Text>

      <Button
        title="Начать викторину"
        onPress={() => navigation.navigate("Quiz")}
        style={styles.button}
      />
      <Button
        title="Посмотреть теорию"
        onPress={() => console.log("Посмотреть теорию (скоро будет!)")}
        style={styles.button}
      />
      <Button
        title="Моя статистика"
        onPress={() => console.log("Моя статистика (скоро будет!)")}
        style={styles.button}
      />

      <View style={styles.logoutButtonContainer}>
        <Button
          title={
            isAuthenticating ? <ActivityIndicator color="#fff" /> : "Выйти"
          } // <-- ИСПОЛЬЗУЕМ isAuthenticating ЗДЕСЬ
          onPress={handleLogout}
          color="red"
          disabled={isAuthenticating} // <-- ИСПОЛЬЗУЕМ isAuthenticating ЗДЕСЬ
        />
      </View>
    </View>
  );
};

export default HomeScreen;
