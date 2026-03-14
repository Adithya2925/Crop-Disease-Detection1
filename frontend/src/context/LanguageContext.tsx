"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

export type Language = "en" | "hi" | "ta";

type Translations = {
  [key in Language]: Record<string, string>;
};

const translations: Translations = {
  en: {
    // Sidebar
    Dashboard: "Dashboard",
    UploadImage: "Upload Image",
    LiveMonitoring: "Automated Monitoring",
    AIAssistant: "AI Assistant",
    WeatherForecast: "Weather Forecast",
    Settings: "Settings",
    PremiumPlan: "Premium Plan",
    FarmerRam: "Farmer",
    WelcomeBack: "Welcome back. Your crops are looking healthy today.",
    ProtectCrops: "Protect Your Crops with AI",
    ProtectDesc: "Get instant disease detection, personalized treatment plans, and weather insights to maximize your farm's yield.",
    AnalyzeImage: "Analyze Image",
    NextPulse: "Next Pulse in",
    LiveScanner: "Live Scanner",
    LocalClimate: "Local Climate",
    Stable: "Stable",
    AgroAssistant: "Agro Assistant",
    Online247: "Online 24/7",
    CropAlerts: "Crop Alerts",

    // Upload
    UploadLeafImage: "Upload Leaf Image",
    DragAndDrop: "Drag and drop a clear image of the crop leaf, or click to browse files.",
    BrowseFiles: "Browse Files",
    Clear: "Clear",
    Analyzing: "Analyzing...",
    DetectionResult: "Detection Result",
    Severity: "Severity",
    Area: "Area",
    EnvRisk: "Env Risk",
    AISolutionTreatment: "AI Solution & Treatment",
    UploadPrompt: "Upload an image to see the crop disease analysis and AI generated treatment recommendations.",
    WaitMsg: "Analyzing...",
    
    // Chat
    ChatPlaceholder: "Ask anything about your farm...",
    PoweredBy: "POWERED BY GROQ · LLAMA 3",
    AgroExpert: "Expert Agriculture AI",
    Disclaim: "AgroVision Assistant may provide general advice. Always verify with local experts.",

    // Weather
    Humidity: "Humidity",
    Temperature: "Temperature",
    Condition: "Condition",
    CheckingWeather: "Checking weather...",
    CurrentWeather: "Current Weather",
    DiseaseRisk: "Disease Risk",
    ClimateInsights: "Climate Insights",
    PredictiveHealthScore: "Predictive Health Score",
    PredictiveHealthDesc: "Based on current environmental parameters",
    DiseasePredictionAnalysis: "Disease Prediction Analysis",
    
    // Monitoring Timeline
    Morning: "Morning",
    Afternoon: "Afternoon",
    Evening: "Evening",
    Night: "Night",
    TimedCaptures: "Timed Captures",
    History: "Plant Health History",
    ViewReport: "View AI Report",
    NoCapture: "Waiting for scheduled time",
    CapturedAt: "Captured at",
    SaveToHistory: "Save to History",
    Discard: "Discard",
    ScanningForLeaves: "Analyzing for crop leaves...",
    NoLeafDetected: "No Clear Leaf Detected",
    ConfirmSave: "Do you want to save this analysis to your history?",
    SavedToHistory: "Success: Saved to History",
    Close: "Close",
    AnalysisError: "Analysis Failed: AI Service temporarily unavailable. Please try again.",
  },
  hi: {
    // Sidebar
    Dashboard: "डैशबोर्ड",
    UploadImage: "छवि अपलोड करें",
    LiveMonitoring: "स्वचालित निगरानी",
    AIAssistant: "एआई सहायक",
    WeatherForecast: "मौसम पूर्वानुमान",
    Settings: "सेटिंग्स",
    PremiumPlan: "प्रीमियम प्लान",
    FarmerRam: "किसान",
    WelcomeBack: "वापसी पर स्वागत है। आज आपकी फसलें स्वस्थ दिख रही हैं।",
    ProtectCrops: "AI से अपनी फसलों की सुरक्षा करें",
    ProtectDesc: "अपनी उपज को अधिकतम करने के लिए त्वरित रोग पहचान, व्यक्तिगत उपचार योजनाएं और मौसम की जानकारी प्राप्त करें।",
    AnalyzeImage: "छवि का विश्लेषण करें",
    NextPulse: "अगला पल्स में",
    LiveScanner: "लाइव स्कैनर",
    LocalClimate: "स्थानीय जलवायु",
    Stable: "स्थिर",
    AgroAssistant: "कृषि सहायक",
    Online247: "24/7 ऑनलाइन",
    CropAlerts: "फसल अलर्ट",

    // Upload
    UploadLeafImage: "पत्ती की छवि अपलोड करें",
    DragAndDrop: "फसल के पत्ते की एक स्पष्ट छवि खींचें और छोड़ें, या फ़ाइलें ब्राउज़ करने के लिए क्लिक करें।",
    BrowseFiles: "फ़ाइलें ब्राउज़ करें",
    Clear: "साफ़ करें",
    Analyzing: "विश्लेषण किया जा रहा है...",
    DetectionResult: "पहचान परिणाम",
    Severity: "गंभीरता",
    Area: "असर",
    EnvRisk: "पर्यावरण जोखिम",
    AISolutionTreatment: "AI समाधान और उपचार",
    UploadPrompt: "फसल रोग विश्लेषण और एआई जनित उपचार सिफारिशें देखने के लिए एक छवि अपलोड करें।",
    WaitMsg: "विश्लेषण किया जा रहा है...",

    // Chat
    ChatPlaceholder: "अपने खेत के बारे में कुछ भी पूछें...",
    PoweredBy: "गрок · लामा 3 द्वारा संचालित",
    AgroExpert: "विशेषज्ञ कृषि AI",
    Disclaim: "एग्रोविज़न सहायक सामान्य सलाह प्रदान कर सकता है। हमेशा स्थानीय विशेषज्ञों से सत्यापित करें।",

    // Weather
    Humidity: "नमी",
    Temperature: "तापमान",
    Condition: "स्थिति",
    CheckingWeather: "मौसम की जाँच हो रही है...",
    CurrentWeather: "वर्तमान मौसम",
    DiseaseRisk: "रोग का जोखिम",
    ClimateInsights: "जलवायु अंतर्दृष्टि",
    PredictiveHealthScore: "अनुमानित स्वास्थ्य स्कोर",
    PredictiveHealthDesc: "वर्तमान पर्यावरणीय मापदंडों के आधार पर",
    DiseasePredictionAnalysis: "रोग भविष्यवाणी विश्लेषण",
    
    // Monitoring Timeline
    Morning: "सुबह",
    Afternoon: "दोपहर",
    Evening: "शाम",
    Night: "रात",
    TimedCaptures: "समयबद्ध कैप्चर",
    History: "पौधों के स्वास्थ्य का इतिहास",
    ViewReport: "AI रिपोर्ट देखें",
    NoCapture: "निर्धारित समय की प्रतीक्षा है",
    CapturedAt: "कैप्चर किया गया",
    SaveToHistory: "इतिहास में सहेजें",
    Discard: "खारिज करें",
    ScanningForLeaves: "फसल के पत्तों का विश्लेषण किया जा रहा है...",
    NoLeafDetected: "कोई स्पष्ट पत्ता नहीं मिला",
    ConfirmSave: "क्या आप इस विश्लेषण को अपने इतिहास में सहेजना चाहते हैं?",
    SavedToHistory: "सफलता: इतिहास में सहेजा गया",
    Close: "बंद करें",
    AnalysisError: "विश्लेषण विफल: एआई सेवा अस्थायी रूप से अनुपलब्ध है। कृपया पुन: प्रयास करें।",
  },
  ta: {
    // Sidebar
    Dashboard: "முகப்புப்பு பலகை",
    UploadImage: "படத்தை பதிவேற்றவும்",
    LiveMonitoring: "தானியங்கி கண்காணிப்பு",
    AIAssistant: "AI உதவியாளர்",
    WeatherForecast: "வானிலை அறிக்கை",
    Settings: "அமைப்புகள்",
    PremiumPlan: "பிரீமியம் திட்டம்",
    FarmerRam: "விவசாயி",
    WelcomeBack: "மீண்டும் வருக. இன்று உங்கள் பயிர்கள் ஆரோக்கியமாக உள்ளன.",
    ProtectCrops: "AI மூலம் உங்கள் பயிர்களைப் பாதுகாக்கவும்",
    ProtectDesc: "உங்கள் மகசூலை அதிகரிக்க உடனடி நோய் கண்டறிதல், தனிப்பயனாக்கப்பட்ட சிகிச்சை திட்டங்கள் மற்றும் வானிலை நுண்ணறிவுகளைப் பெறுங்கள்.",
    AnalyzeImage: "படத்தை பகுப்பாய்வு செய்",
    NextPulse: "அடுத்த படம் பிடிப்பு",
    LiveScanner: "லைவ் ஸ்கேனர்",
    LocalClimate: "உள்ளூர் தட்பவெப்ப நிலை",
    Stable: "நிலையானது",
    AgroAssistant: "வேளாண் உதவியாளர்",
    Online247: "24/7 ஆன்லைன்",
    CropAlerts: "பயிர் எச்சரிக்கைகள்",

    // Upload
    UploadLeafImage: "இலை படத்தை பதிவேற்றவும்",
    DragAndDrop: "இலையின் தெளிவான படத்தை இழுத்து விடவும் அல்லது கோப்புகளை உலாவ கிளிக் செய்யவும்.",
    BrowseFiles: "கோப்புகளை உலாவு",
    Clear: "அழி",
    Analyzing: "பகுப்பாய்வு செய்கிறது...",
    DetectionResult: "கண்டறியும் முடிவு",
    Severity: "தீவிரம்",
    Area: "பகுதி",
    EnvRisk: "சுற்றுச்சூழல் அபாயம்",
    AISolutionTreatment: "AI தீர்வு மற்றும் சிகிச்சை",
    UploadPrompt: "நோய் பகுப்பாய்வு மற்றும் AI சிகிச்சை பரிந்துரைகளை காண படத்தை பதிவேற்றவும்.",
    WaitMsg: "பகுப்பாய்வு...",

    // Chat
    ChatPlaceholder: "உங்கள் பண்ணை பற்றி எதையும் கேளுங்கள்...",
    PoweredBy: "க்ரோக் · லாமா 3 மூலம் இயக்கப்படுகிறது",
    AgroExpert: "நிபுணர் வேளாண் AI",
    Disclaim: "அக்ரோவிஷன் உதவியாளர் பொதுவான ஆலோசனை வழங்கும். எப்போதும் உள்ளூர் நிபுணர்களுடன் சரிபார்க்கவும்.",

    // Weather
    Humidity: "ஈரப்பதம்",
    Temperature: "வெப்பநிலை",
    Condition: "நிலை",
    CheckingWeather: "வானிலை சோதிக்கப்படுகிறது...",
    CurrentWeather: "தற்போதைய வானிலை",
    DiseaseRisk: "நோய் ஆபத்து",
    ClimateInsights: "காலநிலை நுண்ணறிவு",
    PredictiveHealthScore: "முன்கணிப்பு சுகாதார மதிப்பெண்",
    PredictiveHealthDesc: "தற்போதைய சுற்றுச்சூழல் அளவுருக்களின் அடிப்படையில்",
    DiseasePredictionAnalysis: "நோய் கணிப்பு பகுப்பாய்வு",
    
    // Monitoring Timeline
    Morning: "காலை",
    Afternoon: "மதியம்",
    Evening: "மாலை",
    Night: "இரவு",
    TimedCaptures: "நேரமான படம் பிடிப்புகள்",
    History: "பயிர் ஆரோக்கிய வரலாறு",
    ViewReport: "AI அறிக்கையைப் பார்க்கவும்",
    NoCapture: "நேரத்திற்காக காத்திருக்கிறது",
    CapturedAt: "பிடிக்கப்பட்டது",
    SaveToHistory: "வரலாற்றில் சேமிக்கவும்",
    Discard: "புறக்கணிக்கவும்",
    ScanningForLeaves: "பயிர் இலைகளை பகுப்பாய்வு செய்கிறது...",
    NoLeafDetected: "தெளிவான இலை கண்டறியப்படவில்லை",
    ConfirmSave: "இந்த பகுப்பாய்வை உங்கள் வரலாற்றில் சேமிக்க வேண்டுமா?",
    SavedToHistory: "வெற்றி: வரலாற்றில் சேமிக்கப்பட்டது",
    Close: "மூடு",
    AnalysisError: "பகுப்பாய்வு தோல்வியடைந்தது: AI சேவை தற்காலிகமாக கிடைக்கவில்லை. மீண்டும் முயற்சிக்கவும்.",
  },
};

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
