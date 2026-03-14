"use client";

import { useState, useRef, useEffect } from "react";
import { Upload as UploadIcon, Image as ImageIcon, CheckCircle, AlertTriangle, Loader2, Volume2, CloudSun, Target } from "lucide-react";
import axios from "axios";
import { motion } from "framer-motion";
import { useLanguage } from "@/context/LanguageContext";


// Lightweight markdown-to-JSX renderer (no external package)
function MarkdownText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700 font-medium">
      {lines.map((line, i) => {
        if (line.startsWith("## ")) {
          return <h3 key={i} className="text-base font-black text-slate-800 mt-3 mb-1">{line.slice(3)}</h3>;
        }
        if (line.startsWith("- ")) {
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span className="text-primary font-bold mt-0.5">•</span>
              <span dangerouslySetInnerHTML={{ __html: line.slice(2).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>') }} />
            </div>
          );
        }
        if (line.match(/^\d+\. /)) {
          const match = line.match(/^(\d+)\. (.*)/)!;
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span className="text-primary font-bold min-w-[20px]">{match[1]}.</span>
              <span dangerouslySetInnerHTML={{ __html: match[2].replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
            </div>
          );
        }
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return (
          <p key={i} dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>') }} />
        );
      })}
    </div>
  );
}

export default function Upload() {
  const { t, language } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [environmentalRisk, setEnvironmentalRisk] = useState("High"); // Default mock or fetched
  const fileInputRef = useRef<HTMLInputElement>(null);

  const speakResult = () => {
    if (!result || !result.recommendation) return;
    
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    
    const textToSpeak = result.recommendation.replace(/[#*`_]/g, '');
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    
    if (language === 'hi') utterance.lang = 'hi-IN';
    else if (language === 'ta') utterance.lang = 'ta-IN';
    else utterance.lang = 'en-US';

    utterance.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Re-translate recommendation whenever language changes
  useEffect(() => {
    const translateReport = async () => {
      if (!result || !result.plant_name || !result.disease) return;
      
      try {
        setLoading(true);
        const res = await axios.get("http://localhost:8000/translate_report", {
          params: {
            plant_name: result.plant_name,
            disease: result.disease,
            lang: language
          }
        });
        if (res.data.recommendation) {
          setResult((prev: any) => ({
            ...prev,
            recommendation: res.data.recommendation
          }));
        }
      } catch (err) {
        console.error("Failed to translate report:", err);
      } finally {
        setLoading(false);
      }
    };

    // If result exists but recommendation wasn't just generated for this language, translate it.
    // (We know language changed if result is already set)
    translateReport();
  }, [language]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selectedFile = e.dataTransfer.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post("http://localhost:8000/classify", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        params: { lang: language }
      });
      if (res.data.error) {
        setError(res.data.message || res.data.error);
        setResult(null);
      } else if (res.data.is_plant === false) {
        setError("The uploaded image does not appear to be a plant. Please upload a clear image of a leaf.");
        setResult(null);
      } else {
        setResult(res.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to analyze the image.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full overflow-y-auto custom-scrollbar pb-6">
      {/* Upload Region */}
      <div className="w-full lg:w-1/2 flex flex-col gap-4">
        <div className="glass-card p-6 h-full flex flex-col items-center justify-center min-h-[400px]">
          {!preview ? (
            <div
              className="w-full h-full border-2 border-dashed border-slate-300 rounded-3xl flex flex-col items-center justify-center p-8 text-center cursor-pointer hover:bg-black/5 transition-all group"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
            >
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <UploadIcon size={32} className="text-primary shadow-sm" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-slate-800">{t("UploadLeafImage")}</h3>
              <p className="text-slate-500 text-sm mb-6 max-w-[250px] font-medium">
                {t("DragAndDrop")}
              </p>
              <button className="bg-slate-200 text-slate-700 px-6 py-2 rounded-xl text-sm font-bold hover:bg-slate-300 transition-all">
                {t("BrowseFiles")}
              </button>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col relative">
              <div className="relative w-full h-[300px] flex-grow rounded-3xl overflow-hidden bg-slate-100 mb-4 shadow-sm border border-slate-200">
                <img src={preview} alt="Leaf preview" className="w-full h-full object-contain" />
              </div>
              <div className="flex gap-4">
                <button
                  onClick={handleClear}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-800 py-3 rounded-xl font-bold transition-all"
                  disabled={loading}
                >
                  {t("Clear")}
                </button>
                <button
                  onClick={handleUpload}
                  disabled={loading}
                  className="flex-1 bg-primary hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/20"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> {t("Analyzing")}
                    </>
                  ) : (
                    <>
                      <ImageIcon size={18} /> {t("AnalyzeImage")}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* Results Region */}
      <div className="w-full lg:w-1/2 flex flex-col gap-4">
        {error && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4 border border-red-500/30 bg-red-50 rounded-3xl flex items-center gap-3 text-red-600">
            <AlertTriangle size={24} />
            <p className="text-sm font-medium">{error}</p>
          </motion.div>
        )}

        {!result && !error && (
           <div className="glass-card p-8 h-full flex flex-col items-center justify-center text-center rounded-3xl">
              <ImageIcon size={48} className="mb-4 text-slate-300" />
              <p className="text-slate-500 font-medium">{t("UploadPrompt")}</p>
           </div>
        )}

        {result && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col gap-4 h-full">
            {/* Detection Result */}
            <div className="glass-card p-6 rounded-3xl border-l-4 border-l-primary relative bg-white/40">
               <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
               <div className="relative z-10 flex items-start gap-4">
                 <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center shadow-[0_4px_20px_rgba(16,185,129,0.4)]">
                    <CheckCircle size={28} className="text-white" />
                 </div>
                 <div className="flex-1 min-w-0">
                   <h3 className="text-slate-500 text-xs font-bold tracking-widest uppercase mb-1">{t("DetectionResult")}</h3>

                   <h2 className="text-2xl font-black text-slate-800 capitalize leading-tight mb-2 break-words">{result.disease}</h2>
                   <div className="flex flex-wrap gap-2 mt-3 w-full">
                     <span className="bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                       <Target size={12}/> {result.confidence ? (result.confidence * 100).toFixed(1) : 100}%
                     </span>
                     {result.severity_level && result.severity_level !== "None" && (
                       <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${
                         result.severity_level === 'Severe' ? 'bg-red-100 text-red-700 border-red-200' : 
                         result.severity_level === 'Moderate' ? 'bg-orange-100 text-orange-700 border-orange-200' : 
                         'bg-yellow-100 text-yellow-700 border-yellow-200'
                       }`}>
                         {t("Severity")}: {result.severity_level}
                       </span>
                     )}
                     {result.severity_percent !== undefined && result.severity_percent > 0 && (
                       <span className="bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                         {t("Area")}: {result.severity_percent}%
                       </span>
                     )}
                     <span className="bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                       <CloudSun size={12}/> {t("EnvRisk")}: {environmentalRisk}
                     </span>
                   </div>
                 </div>
               </div>
            </div>

            {/* AI Recommendation */}
            <div className="glass-card p-6 rounded-3xl flex-grow overflow-y-auto custom-scrollbar relative">
              <button 
                onClick={speakResult}
                className={`absolute top-6 right-6 p-2 rounded-full transition-all ${isSpeaking ? 'bg-primary text-white animate-pulse' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                title="Voice Assistant"
              >
                <Volume2 size={20} />
              </button>
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-primary">
                <AlertTriangle size={20} className="text-red-500"/> {t("AISolutionTreatment")}
              </h3>
              <div className="text-sm leading-relaxed text-slate-700 font-medium">
                <MarkdownText text={result.recommendation} />
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
