import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Platform } from "react-native";

function resolveApiBaseUrl() {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:8000";
    }
  }

  return process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";
}

export const API_BASE_URL = resolveApiBaseUrl();
export const TOKEN_STORAGE_KEY = "rafiqai_jwt_token";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json"
  }
});

apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (typeof FormData !== "undefined" && config.data instanceof FormData && config.headers) {
    if (typeof (config.headers as any).delete === "function") {
      (config.headers as any).delete("Content-Type");
      (config.headers as any).delete("content-type");
    } else {
      delete (config.headers as any)["Content-Type"];
      delete (config.headers as any)["content-type"];
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    if (!error.response) {
      return Promise.reject({
        message: {
          french: "Pas de connexion internet",
          english: "No internet connection"
        }
      });
    }

    if (error.response?.status === 503) {
      return Promise.reject({
        message: "Service temporairement indisponible"
      });
    }

    return Promise.reject(error);
  }
);

export const api = apiClient;
export default apiClient;
