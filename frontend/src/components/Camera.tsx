"use client";

import { useEffect, useRef, useState } from 'react';
import { 
  Calendar, 
  Clock, 
  History, 
  FileText,
  X,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Camera as CameraIcon,
  Power,
  RotateCw,
  Scan,
  AlertCircle,
  Trash2,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/context/LanguageContext';

interface ScanReport {
  timestamp: string;
  window: string;
  plant: string;
  disease: string;
  recommendation: string;
  image_url: string;
}

interface DailyScans {
  [date: string]: ScanReport[];
}

const getWindowIcon = (window: string) => {
  switch (window.toLowerCase()) {
    case 'morning':   return <Sunrise className="text-orange-400" size={20} />;
    case 'afternoon': return <Sun className="text-yellow-500" size={20} />;
    case 'evening':   return <Sunset className="text-amber-600" size={20} />;
    case 'night':     return <Moon className="text-indigo-400" size={20} />;
    default:          return <CameraIcon className="text-primary" size={20} />;
  }
};

export default function Camera() {
  const { t, language } = useLanguage();
  
  // Live Stream State
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isActive, setIsActive] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  
  // Timeline State
  const [dailyScans, setDailyScans] = useState<DailyScans>({});
  const [selectedScan, setSelectedScan] = useState<ScanReport | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Review Flow State
  const [pendingAnalysis, setPendingAnalysis] = useState<{ plant: string; disease: string; recommendation: string; is_leaf: boolean } | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [countdown, setCountdown] = useState(300); // 5 minutes in seconds

  useEffect(() => {
    fetchScans();
    // Auto-start camera
    startCamera();
  }, []);

  // 5-Minute Auto Sampling with Countdown
  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    if (isActive) {
      intervalId = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            handleAutoCapture();
            return 300;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCountdown(300);
    }
    return () => clearInterval(intervalId);
  }, [isActive]);

  const fetchScans = async () => {
    try {
      setLoadingHistory(true);
      const res = await axios.get("http://localhost:8000/timed_scans");
      setDailyScans(res.data);
    } catch (err) {
      console.error("Failed to fetch timed scans:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsActive(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
    }
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream;
    stream?.getTracks().forEach(track => track.stop());
    setIsActive(false);
  };

  const handleAutoCapture = async () => {
    if (!videoRef.current || !canvasRef.current || !isActive) return;
    
    try {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const imageData = canvasRef.current.toDataURL('image/jpeg', 0.8);
        
        await axios.post("http://localhost:8000/auto_sample", {
          image: imageData,
          lang: language
        });
        fetchScans(); // Refresh history
      }
    } catch (err) {
      console.error("Auto sampling failed:", err);
    }
  };

  const handleManualCapture = async () => {
    if (!videoRef.current || !canvasRef.current || !isActive) return;
    
    setIsCapturing(true);
    try {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        // Draw the current video frame to canvas
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const imageData = canvasRef.current.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imageData);
        
        // Analyze and Save in one step
        const res = await axios.post("http://localhost:8000/manual_capture", {
          image: imageData,
          lang: language
        });
        
        if (res.data.error) throw new Error(res.data.error);
        
        // Update states to show modal
        const report = res.data.report;
        setPendingAnalysis({
          plant: report.plant,
          disease: report.disease,
          recommendation: report.recommendation,
          is_leaf: true // Legacy support
        });
        
        fetchScans(); // Refresh history immediately
      }
    } catch (err: any) {
      console.error("Manual capture failed:", err);
      const errorMsg = err.response?.data?.error || err.message || "Unknown error";
      alert(`${t("AnalysisError")}\n\nDetails: ${errorMsg}`);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCloseReview = () => {
    setPendingAnalysis(null);
    setCapturedImage(null);
  };

  const handleDeleteScan = async (scan: ScanReport) => {
    // Extract date and filename from image_url: /captures/2026-03-14/manual_044219.jpg
    const parts = scan.image_url.split('/'); // ["", "captures", "2026-03-14", "manual_044219.jpg"]
    if (parts.length < 4) return;
    
    const date = parts[2];
    const filename = parts[3].split('.')[0]; // manual_044219
    
    if (!window.confirm("Are you sure you want to delete this scan?")) return;
    
    try {
      const res = await axios.delete(`http://localhost:8000/delete_scan/${date}/${filename}`);
      if (res.data.success) {
        if (selectedScan === scan) setSelectedScan(null);
        fetchScans(); // Refresh timeline
      }
    } catch (err) {
      console.error("Failed to delete scan:", err);
      alert("Failed to delete scan. Please try again.");
    }
  };

  const windows = ['morning', 'afternoon', 'evening', 'night'];

  return (
    <div className="flex flex-col h-full gap-8 pb-10 pr-2 overflow-y-auto custom-scrollbar">
      
      {/* 1. Live Monitoring Section */}
      <section className="flex flex-col gap-4">
        <div className="flex justify-between items-center glass p-4 rounded-3xl">
          <div className="flex items-center gap-3">
             <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
             <span className="font-black text-slate-700 uppercase tracking-tight">Live Crop Scanner</span>
          </div>
          <button 
            onClick={isActive ? stopCamera : startCamera}
            className={`flex items-center gap-2 px-6 py-2 rounded-xl font-bold transition-all ${
              isActive ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-primary text-white shadow-lg shadow-primary/20'
            }`}
          >
            <Power size={18} />
            {isActive ? 'Stop Scanner' : 'Start Scanner'}
          </button>
        </div>

        <div className="relative aspect-video glass-card overflow-hidden rounded-[2.5rem] bg-slate-900 border-4 border-white/50 shadow-2xl group">
          {!isActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-4">
              <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-2">
                <CameraIcon size={40} className="text-slate-600" />
              </div>
              <p className="font-bold text-slate-400">Camera is offline</p>
            </div>
          )}
          
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className={`w-full h-full object-cover transition-opacity duration-700 ${isActive ? 'opacity-100' : 'opacity-0'}`}
          />
          
          <canvas ref={canvasRef} width={800} height={600} className="hidden" />

          {isActive && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
              <button 
                disabled={isCapturing}
                onClick={handleManualCapture}
                className="bg-white/90 hover:bg-white backdrop-blur-md text-slate-800 p-4 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 border border-white"
              >
                {isCapturing ? <RotateCw className="animate-spin" size={24} /> : <Scan size={24} className="text-primary" />}
                <span className="font-black text-sm pr-2">CAPTURE & ANALYZE</span>
              </button>
            </div>
          )}

          {isActive && (
            <div className="absolute top-6 left-6 glass-card bg-slate-900/60 text-white px-5 py-3 flex items-center gap-4 border-white/30 backdrop-blur-xl z-20 shadow-2xl">
              <Clock size={20} className="text-primary animate-pulse" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black tracking-widest uppercase text-white/90 leading-none mb-1.5">{t("NextPulse")}</span>
                <span className="text-2xl font-mono font-black tabular-nums leading-none tracking-tight">
                  {Math.floor(countdown / 60).toString().padStart(1, '0')}:{(countdown % 60).toString().padStart(2, '0')}
                </span>
              </div>
            </div>
          )}

          {isActive && (
            <div className="absolute top-6 right-6 glass-card bg-black/20 text-white px-4 py-2 flex items-center gap-2 border-white/20">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs font-black tracking-widest uppercase">Live Feed</span>
            </div>
          )}
        </div>
      </section>

      {/* 2. Automated History Section */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                 <History size={24} />
              </div>
              <div>
                 <h2 className="text-xl font-black text-slate-800 tracking-tight">{t("TimedCaptures")}</h2>
                 <p className="text-slate-500 text-sm font-medium">{t("History")}</p>
              </div>
           </div>
           <button onClick={fetchScans} className="p-3 hover:bg-black/5 rounded-xl transition-all">
              <RotateCw size={20} className={`text-slate-400 ${loadingHistory ? 'animate-spin' : ''}`} />
           </button>
        </div>

        {loadingHistory && Object.keys(dailyScans).length === 0 ? (
          <div className="py-20 flex items-center justify-center">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        ) : Object.keys(dailyScans).length === 0 ? (
          <div className="py-20 glass-card rounded-3xl flex flex-col items-center justify-center text-slate-400 gap-4 border-dashed">
             <Calendar size={48} className="opacity-30" />
             <p className="font-bold text-sm">{t("NoScansYet") || "Waiting for scheduled captures..."}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
             {Object.entries(dailyScans).map(([date, scans]) => (
               <div key={date} className="flex flex-col gap-6">
                  <div className="flex items-center gap-3">
                     <span className="bg-slate-800 text-white px-4 py-1.5 rounded-xl text-xs font-black tracking-widest">{date}</span>
                     <div className="h-px bg-slate-200 flex-grow" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                     {/* Window Slots */}
                     {windows.map(windowKey => {
                       const scan = scans.find(s => s.window?.toLowerCase() === windowKey);
                       return (
                         <div key={windowKey} className={`glass-card p-5 rounded-3xl border transition-all ${scan ? 'border-primary/20 bg-white hover:shadow-xl' : 'border-slate-100 bg-slate-50 opacity-60'}`}>
                            <div className="flex items-center justify-between mb-4">
                               <div className="flex items-center gap-2">
                                  {getWindowIcon(windowKey)}
                                  <span className="font-black text-xs uppercase tracking-wider text-slate-600">
                                     {t(windowKey.charAt(0).toUpperCase() + windowKey.slice(1))}
                                  </span>
                               </div>
                               {scan && <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-lg">{new Date(scan.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
                            </div>

                            {scan ? (
                              <div className="flex flex-col gap-4">
                                 <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-inner bg-slate-100 border border-slate-200">
                                    <img src={`http://localhost:8000${scan.image_url}`} alt={scan.disease} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-3">
                                       <span className="text-white text-[10px] font-black leading-tight uppercase tracking-tighter">{scan.disease}</span>
                                    </div>
                                 </div>
                                 <div className="flex gap-2">
                                    <button 
                                      onClick={() => setSelectedScan(scan)}
                                      className="flex-grow bg-slate-50 hover:bg-primary/10 text-slate-600 hover:text-primary py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 border border-slate-200"
                                    >
                                       <FileText size={14} /> {t("ViewReport")}
                                    </button>
                                    <button 
                                      onClick={() => handleDeleteScan(scan)}
                                      className="p-2.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl border border-red-100 transition-all shadow-sm"
                                      title="Delete Scan"
                                    >
                                       <Trash2 size={16} />
                                    </button>
                                 </div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center py-10 text-slate-300 gap-2">
                                 <AlertCircle size={24} />
                                 <span className="text-[10px] font-bold uppercase tracking-widest">{t("NoCapture")}</span>
                              </div>
                            )}
                         </div>
                       );
                     })}

                     {/* Manual Captures for this day */}
                     {scans.filter(s => s.window === 'manual').map((scan, i) => (
                        <div key={`manual-${i}`} className="glass-card p-5 rounded-3xl border border-blue-200 bg-blue-50/10 hover:shadow-xl transition-all">
                           <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-2 text-blue-600 font-black text-xs uppercase tracking-wider">
                                 <CameraIcon size={16} /> <span>Manual</span>
                              </div>
                              <span className="text-[10px] font-bold text-blue-400 bg-blue-50 px-2 py-0.5 rounded-lg">{new Date(scan.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                           </div>
                           <div className="flex flex-col gap-4">
                              <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-blue-100">
                                 <img src={`http://localhost:8000${scan.image_url}`} alt={scan.disease} className="w-full h-full object-cover" />
                                 <div className="absolute inset-0 bg-gradient-to-t from-blue-900/60 to-transparent flex items-end p-3">
                                    <span className="text-white text-[10px] font-black leading-tight uppercase tracking-tighter">{scan.disease}</span>
                                 </div>
                              </div>
                              <div className="flex gap-2">
                                 <button onClick={() => setSelectedScan(scan)} className="flex-grow bg-blue-600 text-white py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200">
                                    <FileText size={14} /> {t("ViewReport")}
                                 </button>
                                 <button 
                                   onClick={() => handleDeleteScan(scan)}
                                   className="p-2.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl border border-red-100 transition-all shadow-sm"
                                   title="Delete Scan"
                                 >
                                    <Trash2 size={16} />
                                 </button>
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
             ))}
          </div>
        )}
      </section>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedScan && (
           <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
                onClick={() => setSelectedScan(null)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative glass-card bg-white w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col rounded-[3rem] shadow-2xl"
              >
                 <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner">
                          {getWindowIcon(selectedScan.window)}
                       </div>
                       <div>
                          <h3 className="text-xl font-black text-slate-800 capitalize">{selectedScan.window} Full Analysis</h3>
                          <p className="text-xs text-slate-500 font-black tracking-widest uppercase">{new Date(selectedScan.timestamp).toLocaleString()}</p>
                       </div>
                    </div>
                    <button onClick={() => setSelectedScan(null)} className="p-3 hover:bg-slate-200 rounded-full transition-all">
                       <X size={24} className="text-slate-400" />
                    </button>
                 </div>

                 <div className="flex-grow overflow-y-auto p-8 custom-scrollbar">
                    <div className="flex flex-col gap-8">
                       <div className="relative group">
                          <img src={`http://localhost:8000${selectedScan.image_url}`} className="w-full rounded-[2rem] border-4 border-white shadow-xl" />
                          <div className="absolute top-4 left-4">
                             <span className="bg-primary text-white px-4 py-1.5 rounded-full text-xs font-black shadow-lg uppercase tracking-tighter">
                                {selectedScan.plant}
                             </span>
                          </div>
                       </div>
                       
                       <div>
                          <h2 className="text-3xl font-black leading-tight border-l-8 pl-4 mb-6 border-primary text-slate-800">
                            {selectedScan.disease}
                          </h2>
                          <div className="h-px bg-gradient-to-r from-slate-200 to-transparent mb-6" />
                          <div className="text-slate-700 leading-relaxed font-medium text-lg">
                             <ReportContent content={selectedScan.recommendation} />
                          </div>
                       </div>
                    </div>
                 </div>
              </motion.div>
           </div>
        )}
      </AnimatePresence>

      {/* Manual Capture Review Modal */}
      <AnimatePresence>
        {pendingAnalysis && capturedImage && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-10">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
                onClick={handleCloseReview}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative glass-card bg-white w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-[3rem] shadow-2xl"
              >
                 <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div>
                       <h3 className="text-xl font-black text-slate-800">{t("DetectionResult")}</h3>
                       <p className="text-xs text-slate-500 font-black tracking-widest uppercase">{t("ConfirmSave")}</p>
                    </div>
                    <button onClick={handleCloseReview} className="p-3 hover:bg-slate-200 rounded-full transition-all">
                       <X size={24} className="text-slate-400" />
                    </button>
                 </div>

                 <div className="flex-grow overflow-y-auto p-8 custom-scrollbar">
                        <div className="flex flex-col gap-8">
                           <div className="relative group">
                              <img src={capturedImage} className="w-full rounded-[2rem] border-4 border-white shadow-xl" />
                              <div className="absolute top-4 left-4 flex gap-2">
                                 <span className={`px-4 py-1.5 rounded-full text-xs font-black shadow-lg uppercase tracking-tighter bg-primary text-white`}>
                                    {pendingAnalysis.plant}
                                 </span>
                              </div>
                           </div>
                           
                           <div>
                              <h2 className={`text-3xl font-black leading-tight border-l-8 pl-4 mb-6 border-primary text-slate-800`}>
                                {pendingAnalysis.disease}
                              </h2>
                              <div className="h-px bg-gradient-to-r from-slate-200 to-transparent mb-6" />
                              <div className="prose prose-slate max-w-none prose-p:font-medium prose-p:text-slate-600 whitespace-pre-wrap">
                             {pendingAnalysis.recommendation}
                          </div>
                           </div>
                        </div>
                     </div>

                     <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
                        <button 
                           onClick={handleCloseReview}
                           className="flex-grow py-4 rounded-2xl font-black bg-primary text-white hover:bg-emerald-500 transition-all shadow-lg"
                        >
                           {t("Close") || "Close"}
                        </button>
                     </div>
                  </motion.div>
               </div>
            )}
          </AnimatePresence>
    </div>
  );
}

function ReportContent({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-6">
      {lines.map((line, i) => {
        if (line.match(/^1\.|^2\.|^3\.|^4\.|^## /)) {
           return <h3 key={i} className="text-xl font-black text-slate-900 mt-8 mb-4 border-b-2 border-primary/20 pb-2 w-fit">{line.replace(/## |^\d\.\s*/, '')}</h3>;
        }
        if (line.startsWith('### ')) return <h4 key={i} className="text-lg font-black text-slate-800 mt-4">{line.slice(4)}</h4>;
        if (line.startsWith('- ')) return (
          <div key={i} className="flex gap-4 items-start ml-2 bg-slate-50 p-4 rounded-2xl border border-slate-100">
             <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
             <p className="text-sm font-bold text-slate-700 leading-relaxed">{line.slice(2)}</p>
          </div>
        );
        if (line.trim() === '') return null;
        return <p key={i} className="text-slate-500 font-medium">{line}</p>;
      })}
    </div>
  );
}
