import { Camera } from "expo-camera";

export async function requestCameraAccess() {
  const current = await Camera.getCameraPermissionsAsync();
  if (current.granted) return true;

  const next = await Camera.requestCameraPermissionsAsync();
  return next.granted;
}
