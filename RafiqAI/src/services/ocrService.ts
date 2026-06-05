import apiClient from "./api";
import { normalizeFrontendLanguage } from "../utils/language";

function getImageFileName(imageUri: string) {
  if (imageUri.startsWith("data:") || imageUri.startsWith("blob:")) return "scan.jpg";
  const cleanUri = imageUri.split("?")[0];
  return cleanUri.split("/").pop() || "scan.jpg";
}

function getImageMimeType(imageUri: string, filename: string) {
  const dataMatch = imageUri.match(/^data:([^;]+);/);
  if (dataMatch?.[1]) return dataMatch[1];
  if (filename.toLowerCase().endsWith(".png")) return "image/png";
  if (filename.toLowerCase().endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

async function appendImage(formData: FormData, imageUri: string) {
  const filename = getImageFileName(imageUri);
  const type = getImageMimeType(imageUri, filename);

  if (
    typeof window !== "undefined" &&
    (imageUri.startsWith("data:") || imageUri.startsWith("blob:") || imageUri.startsWith("http"))
  ) {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    if (typeof File !== "undefined") {
      formData.append("image", new File([blob], filename, { type: blob.type || type }));
    } else {
      formData.append("image", blob, filename);
    }
    return;
  }

  formData.append("image", {
    uri: imageUri,
    name: filename,
    type
  } as any);
}

export const ocrService = {
  scanImage: async (imageUri: string, language = "french", disabilityType = "none") => {
    const formData = new FormData();
    await appendImage(formData, imageUri);
    formData.append("language", normalizeFrontendLanguage(language));
    formData.append("disability_type", disabilityType);

    const response = await apiClient.post("/ocr/scan", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    return response.data;
  },

  scanAndRead: async (imageUri: string, language = "french", disabilityType = "none") => {
    return ocrService.scanImage(imageUri, language, disabilityType);
  }
};
