"use client";

import { useState, useEffect } from "react";
import { 
  Camera as CameraIcon, 
  MessageSquare, 
  CloudSun, 
  Languages, 
  LayoutDashboard,
  Bell,
  User,
  Image as ImageIcon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Camera from "@/components/Camera";
import Chat from "@/components/Chat";
import Weather from "@/components/Weather";
import Upload from "@/components/Upload";
import { useLanguage, Language } from "@/context/LanguageContext";

export default function Home() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const { language, setLanguage, t } = useLanguage();

  const [notifications, setNotifications] = useState([
    { id: 1, text: "Weather alert: High humidity detected in your area.", type: "warning" },
    { id: 2, text: "YOLOv8 Model updated successfully.", type: "success" }
  ]);

  return (
    <div className="flex h-screen bg-transparent text-slate-800 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-20 md:w-64 glass-card m-4 rounded-3xl flex flex-col items-center md:items-stretch p-6 gap-8">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center font-bold text-xl shadow-[0_0_20px_rgba(16,185,129,0.5)]">
            A
          </div>
          <span className="hidden md:block font-bold text-xl tracking-tight">AgroVision <span className="text-primary">AI</span></span>
        </div>

        <nav className="flex flex-col gap-2 flex-grow">
          {[
            { id: "dashboard", icon: LayoutDashboard, label: t("Dashboard") },
            { id: "upload", icon: ImageIcon, label: t("UploadImage") },
            { id: "camera", icon: CameraIcon, label: t("LiveMonitoring") },
            { id: "assistant", icon: MessageSquare, label: t("AIAssistant") },
            { id: "weather", icon: CloudSun, label: t("WeatherForecast") },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 ${
                activeTab === item.id 
                  ? "bg-primary text-white shadow-[0_4px_15px_rgba(16,185,129,0.3)]" 
                  : "hover:bg-black/5 text-slate-500 hover:text-slate-800"
              }`}
            >
              <item.icon size={22} />
              <span className="hidden md:block font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex flex-col gap-2">
          <div className="h-px bg-slate-200 my-2" />
          <div className="flex items-center gap-4 p-2">
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-white">
              <User size={20} />
            </div>
            <div className="hidden md:block">
              <div className="text-sm font-bold text-slate-800">{t("FarmerRam")}</div>
              <div className="text-xs text-slate-500">{t("PremiumPlan")}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow flex flex-col p-4 overflow-hidden">
        {/* Header */}
        <header className="flex justify-between items-center px-4 py-2 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gradient">
              {activeTab === "dashboard" ? t("Dashboard") : 
               activeTab === "upload" ? t("UploadImage") :
               activeTab === "camera" ? t("LiveMonitoring") :
               activeTab === "assistant" ? t("AIAssistant") : t("WeatherForecast")}
            </h1>
            <p className="text-slate-500 text-sm font-medium">{t("WelcomeBack")}</p>
          </div>

          <div className="flex items-center gap-4">
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="glass px-4 py-2 flex items-center gap-2 text-sm text-slate-700 font-bold hover:bg-black/5 transition-all outline-none rounded-xl cursor-pointer"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="ta">தமிழ்</option>
            </select>
            <button className="glass p-2 relative text-slate-700 hover:bg-black/5 transition-all">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="flex-grow overflow-y-auto custom-scrollbar pr-2">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                <div className="md:col-span-2 flex flex-col gap-6">
                  {/* Hero Banner */}
                  <div className="glass-card p-8 rounded-3xl relative overflow-hidden bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
                     <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
                     <div className="relative z-10 w-full md:w-3/4">
                        <h2 className="text-3xl font-black text-slate-800 mb-4 tracking-tight">{t("ProtectCrops")}</h2>
                        <p className="text-slate-600 font-medium mb-8 leading-relaxed">
                          {t("ProtectDesc")}
                        </p>
                        <div className="flex flex-wrap gap-4">
                          <button onClick={() => setActiveTab('upload')} className="bg-primary hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md shadow-primary/20 flex items-center gap-2">
                             <ImageIcon size={20} /> {t("AnalyzeImage")}
                          </button>
                          <button onClick={() => setActiveTab('camera')} className="bg-white hover:bg-slate-50 text-slate-700 px-6 py-3 rounded-xl font-bold transition-all border border-slate-200 shadow-sm flex items-center gap-2">
                             <CameraIcon size={20} /> {t("LiveScanner")}
                          </button>
                        </div>
                     </div>
                  </div>
                  
                  {/* Quick Stats / Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="glass-card p-6 flex items-center gap-4 cursor-pointer hover:bg-slate-50 group" onClick={() => setActiveTab('weather')}>
                        <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                           <CloudSun size={28} />
                        </div>
                        <div>
                           <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">{t("LocalClimate")}</div>
                           <div className="text-xl font-black text-slate-800">{t("Stable")}</div>
                        </div>
                     </div>
                     <div className="glass-card p-6 flex items-center gap-4 cursor-pointer hover:bg-slate-50 group" onClick={() => setActiveTab('assistant')}>
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                           <MessageSquare size={28} />
                        </div>
                        <div>
                           <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">{t("AgroAssistant")}</div>
                           <div className="text-xl font-black text-slate-800">{t("Online247")}</div>
                        </div>
                     </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <Weather compact />
                  <div className="glass-card p-6">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-primary">
                      <Bell size={18} /> {t("CropAlerts")}
                    </h3>
                    <div className="space-y-3">
                      {notifications.map(n => (
                        <div key={n.id} className="text-sm p-3 glass rounded-xl border-l-4 border-l-primary bg-primary/10 text-slate-700 font-medium">
                          {n.text}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "camera" && (
              <motion.div
                key="camera"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="h-full"
              >
                <Camera />
              </motion.div>
            )}

            {activeTab === "upload" && (
              <motion.div
                key="upload"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="h-full"
              >
                <Upload />
              </motion.div>
            )}

            {activeTab === "assistant" && (
              <motion.div
                key="assistant"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="h-full"
              >
                <Chat />
              </motion.div>
            )}

            {activeTab === "weather" && (
              <motion.div
                key="weather"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <Weather />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
