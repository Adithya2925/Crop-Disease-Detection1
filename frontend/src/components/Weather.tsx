"use client";

import { useEffect, useState } from 'react';
import { Cloud, Sun, Droplets, Thermometer, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import axios from 'axios';
import { useLanguage } from "@/context/LanguageContext";

export default function Weather({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = async (lat: number, lon: number) => {
      try {
        const res = await axios.get(`http://localhost:8000/weather?lat=${lat}&lon=${lon}`);
        setData(res.data);
      } catch (err) {
        console.error("Weather fetch error", err);
      } finally {
        setLoading(false);
      }
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.error("Geolocation error:", error.message);
          // Fallback location (e.g., Pune, India)
          fetchWeather(18.5204, 73.8567);
        },
        { timeout: 10000 }
      );
    } else {
      // Fallback location if geolocation is not supported
      fetchWeather(18.5204, 73.8567);
    }
  }, []);

  if (loading) return (
    <div className="glass-card p-6 h-40 flex items-center justify-center animate-pulse">
      <div className="text-slate-500 font-bold uppercase tracking-widest">{t("CheckingWeather")}</div>
    </div>
  );

  if (compact) {
    return (
      <div className="glass-card p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
             <h3 className="font-bold text-slate-500 text-xs uppercase tracking-widest">{t("CurrentWeather")}</h3>
             <div className="text-2xl font-bold text-slate-800">{data?.temp}°C</div>
          </div>
          <Sun className="text-yellow-500" size={32} />
        </div>
        <div className="flex gap-4 text-sm text-slate-600 font-medium">
           <div className="flex items-center gap-1"><Droplets size={14} className="text-secondary" /> {data?.humidity}%</div>
           <div className="flex items-center gap-1"><Thermometer size={14} className="text-red-500" /> {data?.temp}°C</div>
        </div>
        <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
           <div className="text-[10px] font-bold text-red-500 uppercase flex items-center gap-1">
             <AlertTriangle size={12} /> {t("DiseaseRisk")}
           </div>
           <div className="text-sm font-medium mt-1">{data?.disease_risk || 'Moderate'}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-8 flex flex-col items-center justify-center gap-4">
          <Sun size={64} className="text-yellow-500 bg-yellow-500/10 p-4 rounded-3xl" />
          <div className="text-center">
            <div className="text-4xl font-black text-slate-800">{data?.temp}°C</div>
            <div className="text-slate-500 font-medium">{data?.condition}</div>
            <div className="text-xs text-slate-400 mt-1 font-bold">{data?.location}</div>
          </div>
        </div>
        
        <div className="md:col-span-2 glass-card p-8">
           <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-800">
             <Info className="text-primary" /> {t("ClimateInsights")}
           </h2>
           <div className="grid grid-cols-2 gap-8">
             <div className="space-y-2">
               <div className="text-slate-500 text-sm font-bold flex items-center gap-2"><Droplets size={16} /> {t("Humidity")}</div>
               <div className="text-2xl font-bold text-slate-800">{data?.humidity}%</div>
               <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                 <div className="bg-secondary h-full" style={{ width: `${data?.humidity}%` }} />
               </div>
             </div>
             <div className="space-y-2">
               <div className="text-slate-500 text-sm font-bold flex items-center gap-2"><Thermometer size={16} /> {t("Temperature")}</div>
               <div className="text-2xl font-bold text-slate-800">{data?.temp}°C</div>
               <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                 <div className="bg-red-500 h-full" style={{ width: `${(data?.temp / 50) * 100}%` }} />
               </div>
             </div>
           </div>
        </div>
      </div>

      <div className="glass-card p-8">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-800">
           <AlertTriangle className="text-red-500" /> {t("DiseasePredictionAnalysis")}
        </h2>
        <div className="bg-white/60 backdrop-blur-sm p-6 rounded-3xl border border-white/80 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${data?.humidity > 80 ? 'bg-red-500' : 'bg-primary'}`}>
                {data?.humidity > 80 ? <ShieldAlert className="text-white" /> : <CheckCircle className="text-white" />}
              </div>
              <div>
                <div className="font-bold text-lg text-slate-800">{t("PredictiveHealthScore")}</div>
                <div className="text-slate-500 font-medium text-sm">{t("PredictiveHealthDesc")}</div>
              </div>
            </div>
            
            <p className="text-sm leading-relaxed text-slate-700 font-medium">
              The current humidity of <b>{data?.humidity}%</b> coupled with a temperature of <b>{data?.temp}°C</b> 
              results in a <b>{data?.disease_risk}</b>. 
              {data?.humidity > 70 ? 
                " We recommend monitoring your tomato crops for Early Blight and Septoria Leaf Spot, as these conditions are ideal for fungal growth." : 
                " Your crops are currently in a safe environmental zone. Keep maintaining regular irrigation."}
            </p>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    </div>
  );
}

function ShieldAlert({ className }: { className?: string }) {
  return <AlertTriangle className={className} />;
}
