import React, { useState, useRef } from 'react';
import { Camera, Upload, Utensils, Sparkles, Loader2, X } from 'lucide-react';
import { analyzeFoodImage, editImageWithPrompt } from './services/geminiService';
import NutritionDisplay from './components/NutritionDisplay';
import ImageEditor from './components/ImageEditor';
import { NutritionData } from './types';

const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [nutritionData, setNutritionData] = useState<NutritionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle File Upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      setError("Image size too large. Please upload an image under 10MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setImage(base64);
      setOriginalImage(base64);
      setNutritionData(null);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  // Actions
  const handleAnalyze = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const data = await analyzeFoodImage(image);
      setNutritionData(data);
    } catch (err: any) {
      setError(err.message || "Failed to analyze image");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleEdit = async (prompt: string) => {
    if (!image) return;
    setIsEditing(true);
    setError(null);
    try {
      const newImage = await editImageWithPrompt(image, prompt);
      setImage(newImage);
      // We keep nutrition data if the food hasn't fundamentally changed, 
      // but usually editing invalidates analysis. Let's clear it to be safe.
      setNutritionData(null); 
    } catch (err: any) {
      setError(err.message || "Failed to edit image");
    } finally {
      setIsEditing(false);
    }
  };

  const handleResetImage = () => {
    setImage(originalImage);
    setNutritionData(null);
  };

  const clearAll = () => {
    setImage(null);
    setOriginalImage(null);
    setNutritionData(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 p-2 rounded-lg">
              <Utensils className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-500">
              NutriSnap
            </h1>
          </div>
          <div className="text-xs font-medium text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
            Powered by Gemini
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-8">
        
        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-100 rounded-xl flex items-center justify-between animate-fade-in">
            <span>{error}</span>
            <button onClick={() => setError(null)}><X className="w-5 h-5 opacity-50 hover:opacity-100" /></button>
          </div>
        )}

        {/* Initial Upload State */}
        {!image && (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <div className="bg-white p-12 rounded-3xl shadow-sm border border-dashed border-gray-300 w-full max-w-md text-center hover:border-emerald-400 transition-colors">
              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Camera className="w-10 h-10 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Capture your meal</h2>
              <p className="text-gray-500 mb-8">Upload a photo to analyze nutrition or edit creatively.</p>
              
              <div className="flex flex-col gap-3">
                <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2">
                  <Upload className="w-5 h-5" />
                  <span>Upload Photo</span>
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleFileUpload} 
                  />
                </label>
                <p className="text-xs text-gray-400 mt-2">Supports JPG, PNG, WebP up to 10MB</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Interface */}
        {image && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left Column: Image & Controls */}
            <div className="flex flex-col gap-6">
              <div className="relative group rounded-2xl overflow-hidden shadow-xl bg-gray-900 aspect-square">
                 <img 
                   src={image} 
                   alt="Analyzed food" 
                   className="w-full h-full object-cover"
                 />
                 <button 
                   onClick={clearAll}
                   className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100"
                 >
                   <X className="w-5 h-5" />
                 </button>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || isEditing}
                  className={`flex items-center justify-center gap-2 p-4 rounded-xl font-semibold text-lg transition-all ${
                    isAnalyzing 
                      ? 'bg-emerald-100 text-emerald-700 cursor-wait' 
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20'
                  }`}
                >
                  {isAnalyzing ? <Loader2 className="animate-spin w-5 h-5" /> : <Utensils className="w-5 h-5" />}
                  <span>Analyze</span>
                </button>
                
                {/* Visual indicator for edit mode is handled by the editor component below, 
                    but we keep layout consistent */}
                <div className="flex items-center justify-center p-4 bg-purple-50 text-purple-700 rounded-xl font-medium border border-purple-100 gap-2">
                   <Sparkles className="w-5 h-5" />
                   <span>Magic Editor Active</span>
                </div>
              </div>

              {/* Editor Component */}
              <ImageEditor 
                onEdit={handleEdit} 
                isEditing={isEditing} 
                onReset={handleResetImage}
                hasEdited={image !== originalImage}
              />
            </div>

            {/* Right Column: Results */}
            <div className="flex flex-col gap-6">
              {/* Introduction / Placeholder State */}
              {!nutritionData && !isAnalyzing && (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50/50 min-h-[300px]">
                  <Utensils className="w-12 h-12 mb-4 opacity-20" />
                  <p>Tap "Analyze" to see nutritional breakdown</p>
                  <p className="text-sm mt-2">or use the Magic Editor to transform your image.</p>
                </div>
              )}

              {/* Loading State for Analysis */}
              {isAnalyzing && (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center animate-pulse min-h-[300px]">
                  <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-6"></div>
                  <h3 className="text-lg font-semibold text-gray-700">Analyzing your food...</h3>
                  <p className="text-gray-500">identifying ingredients and calculating macros</p>
                </div>
              )}

              {/* Results Display */}
              {nutritionData && (
                <div className="animate-fade-in-up">
                  <NutritionDisplay data={nutritionData} />
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      
      <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
        }
        @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .animate-fade-in {
            animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;