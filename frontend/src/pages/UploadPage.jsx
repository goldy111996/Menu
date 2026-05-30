import React, { useState, useCallback, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, ChevronRight, CheckCircle2, Zap } from "lucide-react";
import { DEMO_ITEMS, DEMO_METRICS, DEMO_THRESHOLDS } from "@/constants/demoData";
import { UPLOAD } from "@/constants/testIds";

const BG_URL =
  "https://static.prod-images.emergentagent.com/jobs/6785e61d-98e2-403d-8381-0ac278214009/images/0c09d4aa88534422f0e941e82c8e690c32396bc2778a70b80923b75bfb388fc1.png";

const LOGO_URL =
  "https://static.prod-images.emergentagent.com/jobs/6785e61d-98e2-403d-8381-0ac278214009/images/97a3b5508fca9b9ac7a4a7e605014a2426d049bae0ade83821669c0b5287b543.png";

const FILE_ZONES = [
  {
    key: "menu",
    label: "Menu Sheet",
    testId: UPLOAD.menuDropzone,
    inputId: UPLOAD.menuFileInput,
    description: "Item Name, Category, Price, Availability",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  },
  {
    key: "orders",
    label: "Order Data",
    testId: UPLOAD.ordersDropzone,
    inputId: UPLOAD.ordersFileInput,
    description: "Order ID, Timestamp, Items, Quantities, Total",
    icon: "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
  {
    key: "ingredients",
    label: "Ingredient Costs",
    testId: UPLOAD.ingredientsDropzone,
    inputId: UPLOAD.ingredientsFileInput,
    description: "Item Name, Ingredients, Qty/Recipe, Cost",
    icon: "M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z",
  },
];

function DropZone({ zone, file, onFile }) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOver(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) onFile(zone.key, dropped);
    },
    [zone.key, onFile]
  );

  const handleChange = (e) => {
    if (e.target.files[0]) onFile(zone.key, e.target.files[0]);
  };

  return (
    <div
      data-testid={zone.testId}
      className={`relative flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200
        ${file ? "border-emerald-400 bg-emerald-50/60" : dragOver ? "border-orange-500 bg-orange-50/50" : "border-stone-300 bg-white/70 hover:border-orange-400 hover:bg-orange-50/30"}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        data-testid={zone.inputId}
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={handleChange}
      />
      <div className={`p-3 rounded-full ${file ? "bg-emerald-100" : "bg-stone-100"}`}>
        {file ? (
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        ) : (
          <svg className="w-6 h-6 text-stone-500" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d={zone.icon} />
          </svg>
        )}
      </div>
      <div className="text-center">
        <p className={`text-sm font-semibold ${file ? "text-emerald-700" : "text-stone-700"}`}>
          {file ? file.name : zone.label}
        </p>
        <p className="text-xs text-stone-400 mt-0.5">
          {file ? "File ready" : zone.description}
        </p>
      </div>
      {!file && (
        <p className="text-xs text-stone-400 flex items-center gap-1">
          <Upload className="w-3 h-3" /> CSV or Excel
        </p>
      )}
    </div>
  );
}

export default function UploadPage({ onDataLoaded, apiBase }) {
  const [files, setFiles] = useState({ menu: null, orders: null, ingredients: null });
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback((key, file) => {
    setFiles((prev) => ({ ...prev, [key]: file }));
  }, []);

  const allFilesReady = files.menu && files.orders && files.ingredients;

  const handleUpload = async () => {
    if (!allFilesReady) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("menu_file", files.menu);
      formData.append("orders_file", files.orders);
      formData.append("ingredients_file", files.ingredients);
      const res = await axios.post(`${apiBase}/process-upload`, formData);
      toast.success("Data processed successfully!");
      onDataLoaded(res.data);
    } catch (err) {
      toast.error("Upload failed. Please check your file formats.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemo = () => {
    toast.success("Demo data loaded!", { description: "Bhatinda Junction — 18 menu items ready." });
    onDataLoaded({ items: DEMO_ITEMS, metrics: DEMO_METRICS, thresholds: DEMO_THRESHOLDS });
  };

  return (
    <div
      data-testid={UPLOAD.page}
      className="min-h-screen relative flex items-center justify-center overflow-hidden"
    >
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40"
        style={{ backgroundImage: `url(${BG_URL})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50/60 via-amber-50/40 to-stone-100/80" />

      {/* Main card */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-4 py-10 animate-scale-in">
        <div className="bg-white/85 backdrop-blur-xl rounded-2xl shadow-xl shadow-stone-200/60 border border-stone-200/80 overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-8 pb-6 text-center border-b border-stone-100">
            <img
              src={LOGO_URL}
              alt="Bhatinda Junction"
              className="h-14 w-auto mx-auto mb-4 object-contain"
            />
            <h1 className="text-3xl font-semibold text-stone-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
              AI Menu Intelligence
            </h1>
            <p className="text-stone-500 text-sm mt-1.5">
              Upload your restaurant data to unlock actionable profit insights
            </p>
          </div>

          {/* Upload zones */}
          <div className="px-8 py-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-4">
              Upload 3 Datasets
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {FILE_ZONES.map((zone) => (
                <DropZone key={zone.key} zone={zone} file={files[zone.key]} onFile={handleFile} />
              ))}
            </div>

            {/* Process button */}
            {allFilesReady && (
              <button
                data-testid={UPLOAD.processBtn}
                onClick={handleUpload}
                disabled={loading}
                className="mt-5 w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700 transition-colors duration-200 disabled:opacity-60"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                    </svg>
                    Processing data…
                  </span>
                ) : (
                  <>
                    <FileSpreadsheet className="w-4 h-4" />
                    Analyse My Menu
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-stone-200" />
              <span className="text-xs text-stone-400 font-medium">or</span>
              <div className="flex-1 h-px bg-stone-200" />
            </div>

            {/* Demo data button */}
            <button
              data-testid={UPLOAD.demoDataBtn}
              onClick={handleLoadDemo}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-stone-900 text-white font-semibold text-sm hover:bg-stone-800 transition-colors duration-200"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              Load Bhatinda Junction Demo
              <ChevronRight className="w-4 h-4" />
            </button>

            <p className="text-center text-xs text-stone-400 mt-3">
              18 North Indian dishes · Real-time AI analysis · Instant dashboard
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
