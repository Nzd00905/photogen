/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef } from 'react';
import { Camera, Download, RefreshCw, Upload, Loader2, ImageIcon, Sparkles } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export default function App() {
  const [beforeImage, setBeforeImage] = useState<string | null>(null);
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterImage, setAfterImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [photoType, setPhotoType] = useState<'passport' | 'headshot'>('passport');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBeforeFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setBeforeImage(e.target?.result as string);
      reader.readAsDataURL(file);
      setAfterImage(null);
    }
  };

  const handleGenerate = async () => {
    if (!beforeFile) return;
    setIsGenerating(true);
    try {
      const base64DataUrl = await fileToBase64(beforeFile);
      const base64Data = base64DataUrl.split(',')[1];
      const mimeType = beforeFile.type;

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType,
              },
            },
            {
              text: photoType === 'passport' 
                ? 'Transform this casual selfie into a professional passport size photo. The person should be wearing a formal dark suit, facing forward, with a plain light gray background. Maintain the person\'s facial features exactly. High quality, professional lighting.'
                : 'Transform this casual selfie into a professional corporate headshot. The person should be wearing stylish business professional attire, with a softly blurred modern office or studio background. Maintain the person\'s facial features exactly. High quality, cinematic professional lighting, natural posture.',
            },
          ],
        },
      });

      const parts = response.candidates?.[0]?.content?.parts;
      if (parts) {
        for (const part of parts) {
          if (part.inlineData) {
            const generatedBase64 = part.inlineData.data;
            setAfterImage(`data:image/png;base64,${generatedBase64}`);
            break;
          }
        }
      }
    } catch (error) {
      console.error("Error generating image:", error);
      alert("Failed to generate image. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!afterImage) return;
    const a = document.createElement('a');
    a.href = afterImage;
    a.download = 'passport-photo.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReset = () => {
    setBeforeImage(null);
    setBeforeFile(null);
    setAfterImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans flex flex-col items-center py-16 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 leading-tight">
          Generate Passport & Headshots<br />
          <span className="text-[#FFB800]">in Seconds</span>
        </h1>
        <p className="text-gray-400 text-base md:text-lg max-w-lg mx-auto">
          Upload a casual selfie and our AI transforms it into a polished passport photo or professional headshot.
        </p>
      </div>

      {/* Main Card */}
      <div className="bg-[#141414] rounded-2xl p-6 md:p-8 w-full max-w-3xl border border-[#222] mb-16 shadow-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
          {/* Before Image */}
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-gray-500 tracking-wider uppercase mb-3">Before</span>
            <div 
              className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-[#222] border-2 transition-colors ${!beforeImage ? 'border-dashed border-gray-600 hover:border-gray-400 cursor-pointer flex flex-col items-center justify-center' : 'border-transparent'}`}
              onClick={() => !beforeImage && fileInputRef.current?.click()}
            >
              {beforeImage ? (
                <>
                  <img src={beforeImage} alt="Casual selfie before" className="w-full h-full object-cover" />
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="absolute bottom-4 right-4 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm transition-colors"
                    title="Change photo"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="text-center p-6">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-3" />
                  <p className="text-sm text-gray-300 font-medium">Click to upload selfie</p>
                  <p className="text-xs text-gray-500 mt-1">JPG, PNG up to 5MB</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
              />
            </div>
          </div>

          {/* After Image */}
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-[#FFB800] tracking-wider uppercase mb-3">After</span>
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#222] border-2 border-transparent flex flex-col items-center justify-center">
              {afterImage ? (
                <img src={afterImage} alt="Professional passport photo after" className="w-full h-full object-cover" />
              ) : isGenerating ? (
                <div className="text-center p-6 flex flex-col items-center">
                  <Loader2 className="w-8 h-8 text-[#FFB800] animate-spin mb-3" />
                  <p className="text-sm text-gray-300 font-medium animate-pulse">Generating your photo...</p>
                  <p className="text-xs text-gray-500 mt-1">This takes a few seconds</p>
                </div>
              ) : (
                <div className="text-center p-6">
                  <ImageIcon className="w-8 h-8 text-gray-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500 font-medium">Result will appear here</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {!afterImage && (
          <div className="flex bg-[#222] p-1.5 rounded-xl mb-6 max-w-md mx-auto">
            <button
              onClick={() => setPhotoType('passport')}
              disabled={isGenerating}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${photoType === 'passport' ? 'bg-[#333] text-white shadow-md' : 'text-gray-400 hover:text-gray-200'} ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Passport Photo
            </button>
            <button
              onClick={() => setPhotoType('headshot')}
              disabled={isGenerating}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${photoType === 'headshot' ? 'bg-[#333] text-white shadow-md' : 'text-gray-400 hover:text-gray-200'} ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Professional Headshot
            </button>
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-4">
          {!afterImage ? (
            <button 
              onClick={handleGenerate}
              disabled={!beforeImage || isGenerating}
              className={`flex-1 font-semibold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-colors ${
                !beforeImage || isGenerating 
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed' 
                  : 'bg-[#FFB800] hover:bg-[#e6a600] text-black'
              }`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate {photoType === 'passport' ? 'Passport Photo' : 'Headshot'}
                </>
              )}
            </button>
          ) : (
            <>
              <button 
                onClick={handleDownload}
                className="flex-1 bg-[#FFB800] hover:bg-[#e6a600] text-black font-semibold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-5 h-5" />
                Download Headshot
              </button>
              <button 
                onClick={handleReset}
                className="bg-[#1a1a1a] hover:bg-[#222] text-white font-medium py-3.5 px-8 rounded-xl flex items-center justify-center gap-2 transition-colors border border-[#333]"
              >
                <RefreshCw className="w-5 h-5" />
                New Photo
              </button>
            </>
          )}
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-3 gap-4 md:gap-8 text-center max-w-2xl w-full mb-24">
        <div>
          <h3 className="text-gray-200 font-medium text-sm md:text-base mb-1">AI Powered</h3>
          <p className="text-gray-500 text-xs md:text-sm">Gemini vision model</p>
        </div>
        <div>
          <h3 className="text-gray-200 font-medium text-sm md:text-base mb-1">Instant</h3>
          <p className="text-gray-500 text-xs md:text-sm">Results in seconds</p>
        </div>
        <div>
          <h3 className="text-gray-200 font-medium text-sm md:text-base mb-1">Private</h3>
          <p className="text-gray-500 text-xs md:text-sm">Nothing stored</p>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-auto text-center flex flex-col items-center gap-3">
        <div className="flex items-center gap-2 text-gray-200 font-medium text-sm">
          <div className="bg-[#FFB800] text-black p-1 rounded">
            <Camera className="w-4 h-4" />
          </div>
          Passport Photo Gen
        </div>
        <p className="text-gray-600 text-xs">
          © 2026 Passport Photo Gen by Jidetheblogger. <a href="#" className="hover:text-gray-400 transition-colors">Privacy Policy</a>
        </p>
      </footer>
    </div>
  );
}
