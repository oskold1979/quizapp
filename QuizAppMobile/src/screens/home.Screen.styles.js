import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  subtitle: {
    fontSize: 18,
    color: "#555",
    marginBottom: 40,
  },
  button: {
    width: "80%",
    minWidth: "100px",
    marginBottom: 15,
    borderRadius: 8,
  },
  logoutButtonContainer: {
    marginTop: 50,
  },
});

export default styles;
