import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  Image as ImageIcon, 
  CheckCircle2, 
  Copy, 
  Download, 
  Share2, 
  Settings, 
  Sun, 
  Moon,
  Trash2,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeImage } from './lib/gemini';

// --- Components ---

const Navbar = () => (
  <nav className="h-16 border-b border-slate-700/50 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-xl z-50">
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-violet-500 rounded-lg flex items-center justify-center">
        <Share2 className="w-5 h-5 text-white" />
      </div>
      <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
        UI-2-JSON
      </span>
    </div>
    <div className="flex items-center gap-4 text-slate-400">
      <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
        <Sun className="w-5 h-5" />
      </button>
      <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
        <Settings className="w-5 h-5" />
      </button>
      <div className="h-4 w-[1px] bg-slate-700/50 mx-2" />
      <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors">
        Feedback
      </button>
    </div>
  </nav>
);

const EmptyState = ({ onDrop }: { onDrop: (files: File[]) => void }) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  });

  return (
    <div 
      {...getRootProps()} 
      className={`w-full max-w-lg aspect-square border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-4 cursor-pointer transition-all ${
        isDragActive 
        ? 'border-blue-500 bg-blue-500/5' 
        : 'border-slate-700 hover:border-slate-500 hover:bg-slate-800/20'
      }`}
    >
      <input {...getInputProps()} />
      <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center">
        <Upload className={`w-8 h-8 ${isDragActive ? 'text-blue-500' : 'text-slate-400'}`} />
      </div>
      <div className="text-center">
        <p className="text-lg font-medium text-slate-200">
          Drop your UI design here
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Support JPG, PNG, WEBP up to 10MB
        </p>
      </div>
    </div>
  );
};

const ImagePreview = ({ file, onClear }: { file: File, onClear: () => void }) => {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-8 group">
      <AnimatePresence>
        {preview && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative max-w-full max-h-full rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10"
          >
            <img src={preview} alt="Upload preview" className="block max-w-full max-h-[70vh] object-contain" />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
              <button 
                onClick={onClear}
                className="p-3 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg transition-transform hover:scale-110"
              >
                <Trash2 className="w-6 h-6" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const JsonToolBar = ({ onCopy, onDownload, processing }: { onCopy: () => void, onDownload: () => void, processing: boolean }) => (
  <div className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-[#1e1e1e]">
    <div className="flex items-center gap-2">
      <div className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
      <div className="w-2.5 h-2.5 rounded-full bg-amber-500/50" />
      <div className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
      <span className="text-xs font-mono text-slate-500 ml-2">analysis_result.json</span>
    </div>
    <div className="flex items-center gap-2">
      <button 
        onClick={onCopy}
        disabled={processing}
        className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-white/5 rounded-md text-xs font-medium text-slate-400 transition-colors disabled:opacity-50"
      >
        <Copy className="w-3.5 h-3.5" />
        Copy
      </button>
      <button 
        onClick={onDownload}
        disabled={processing}
        className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-white/5 rounded-md text-xs font-medium text-slate-400 transition-colors disabled:opacity-50"
      >
        <Download className="w-3.5 h-3.5" />
        Download
      </button>
      <button 
        disabled={processing}
        className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white rounded-md text-xs font-bold transition-all disabled:opacity-50 shadow-lg shadow-blue-500/10"
      >
        Send to AI
      </button>
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [jsonOutput, setJsonOutput] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile) {
      setFile(selectedFile);
      processImage(selectedFile);
    }
  }, []);

  const processImage = async (imageFile: File) => {
    setIsProcessing(true);
    setError(null);
    try {
      const buffer = await imageFile.arrayBuffer();
      const result = await analyzeImage(buffer, imageFile.type);
      setJsonOutput(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze image. Ensure your GEMINI_API_KEY is correct.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    if (jsonOutput) {
      navigator.clipboard.writeText(JSON.stringify(jsonOutput, null, 2));
    }
  };

  const handleDownload = () => {
    if (jsonOutput) {
      const blob = new Blob([JSON.stringify(jsonOutput, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'analysis_result.json';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const clearAll = () => {
    setFile(null);
    setJsonOutput(null);
    setError(null);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden font-sans">
      <Navbar />
      
      <main className="flex-1 flex flex-col lg:flex-row p-4 gap-4 overflow-hidden">
        {/* Left Section: Input Preview */}
        <section className="flex-1 flex flex-col glass-panel rounded-2xl overflow-hidden relative">
          <div className="p-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/20">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-semibold tracking-wide text-slate-300">Design Canvas</h2>
            </div>
          </div>
          
          <div className="flex-1 flex items-center justify-center bg-slate-900/30 overflow-hidden">
            {!file ? (
              <EmptyState onDrop={handleDrop} />
            ) : (
              <ImagePreview file={file} onClear={clearAll} />
            )}
          </div>

          {/* Status Bar */}
          <div className="h-10 border-t border-slate-700/50 bg-slate-900/40 px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              {isProcessing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-blue-400">AI Processing...</span>
                </>
              ) : error ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-[10px] font-mono text-red-400 truncate max-w-[300px]">{error}</span>
                </>
              ) : file ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">Ready for analysis</span>
                </>
              ) : (
                <span className="text-[10px] font-mono text-slate-600 uppercase tracking-widest">Waiting for upload</span>
              )}
            </div>
            {file && (
              <div className="text-[10px] font-mono text-slate-500">
                {(file.size / 1024 / 1024).toFixed(2)} MB • {file.type.split('/')[1].toUpperCase()}
              </div>
            )}
          </div>
        </section>

        {/* Right Section: JSON Output */}
        <section className="w-full lg:w-[40%] flex flex-col bg-[#1e1e1e] border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl">
          <JsonToolBar 
            onCopy={handleCopy} 
            onDownload={handleDownload} 
            processing={isProcessing || !jsonOutput} 
          />
          
          <div className="flex-1 overflow-auto p-6 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
            {isProcessing ? (
              <div className="h-full flex flex-col items-center justify-center gap-4">
                <div className="flex gap-1.5">
                  <motion.div 
                    animate={{ scale: [1, 1.5, 1] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0 }}
                    className="w-2 h-2 bg-blue-500 rounded-full" 
                  />
                  <motion.div 
                    animate={{ scale: [1, 1.5, 1] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                    className="w-2 h-2 bg-blue-500 rounded-full" 
                  />
                  <motion.div 
                    animate={{ scale: [1, 1.5, 1] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                    className="w-2 h-2 bg-blue-500 rounded-full" 
                  />
                </div>
                <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">Generating Schema</p>
              </div>
            ) : jsonOutput ? (
              <pre className="syntax-highlight">
                {JSON.stringify(jsonOutput, null, 2).split('\n').map((line, i) => (
                  <div key={i} className="flex gap-4 hover:bg-white/5 transition-colors group">
                    <span className="w-8 text-right text-slate-600 select-none group-hover:text-slate-400">{i + 1}</span>
                    <span className={
                      line.includes(':') 
                      ? 'text-slate-300' 
                      : line.includes('{') || line.includes('}') || line.includes('[') || line.includes(']')
                      ? 'text-slate-500' 
                      : 'text-violet-400'
                    }>
                      {line.replace(/("[^"]+"): /g, '$1: ')}
                    </span>
                  </div>
                ))}
              </pre>
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-600">
                <p className="text-sm font-mono italic">Waiting for analysis...</p>
                <p className="text-xs text-slate-700">Upload a design to see the structural JSON</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
