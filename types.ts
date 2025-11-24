export interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  foodName: string;
  summary: string;
}

export interface AppState {
  currentImage: string | null; // Base64 string
  isAnalyzing: boolean;
  isEditing: boolean;
  nutritionData: NutritionData | null;
  editPrompt: string;
  error: string | null;
}

export enum GeminiModel {
  ANALYSIS = 'gemini-3-pro-preview',
  EDITING = 'gemini-2.5-flash-image'
}