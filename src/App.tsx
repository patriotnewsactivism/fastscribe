import { useState, useRef } from 'react';
import { Dropzone } from './components/Dropzone';
import { extractAudio } from './lib/ffmpeg';
import { transcribeAudio } from './services/whisperService';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, CheckCircle2, AlertCircle, FileAudio, Copy, Check } from 'lucide-react';
import { cn } from './lib/utils';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'initializing' | 'extracting' | 'uploading' | 'transcribing' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setStatus('initializing');
    setProgress(0);
    setError('');
    setTranscription('');

    try {
      // 1. Extract Audio Locally
      const audioBlob = await extractAudio(
        selectedFile, 
        (p) => setProgress(Math.round(p * 100)),
        (s) => setStatus(s)
      );

      // 2. Transcribe Audio
      setStatus('uploading');
      setProgress(0);
      const text = await transcribeAudio(audioBlob, (transcribeStatus, p) => {
        if (transcribeStatus === 'uploading') {
          setStatus('uploading');
        } else if (transcribeStatus === 'processing') {
          setStatus('transcribing');
        }
        setProgress(p);
      });
      
      setTranscription(text);
      setStatus('success');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during transcription.');
      setStatus('error');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(transcription);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setFile(null);
    setStatus('idle');
    setProgress(0);
    setTranscription('');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200">
      <div className="max-w-3xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <header className="text-center mb-12">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl"
          >
            Fast<span className="text-emerald-500">Scribe</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-slate-600 max-w-xl mx-auto"
          >
            Lightning-fast video transcription. We extract the audio locally in your browser to save bandwidth, then transcribe it with high accuracy.
          </motion.p>
        </header>

        <main className="space-y-8">
          <AnimatePresence mode="wait">
            {status === 'idle' && (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <Dropzone onFileSelect={handleFileSelect} />
              </motion.div>
            )}

            {(status === 'initializing' || status === 'extracting' || status === 'uploading' || status === 'transcribing') && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center"
              >
                <div className="flex flex-col items-center justify-center space-y-6">
                  <div className="relative">
                    <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
                    {status !== 'initializing' && (
                      <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-emerald-700">
                        {progress}%
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold text-slate-800">
                      {status === 'initializing' ? 'Downloading AI Engine...' : status === 'extracting' ? 'Extracting Audio...' : status === 'uploading' ? 'Uploading Audio...' : 'Transcribing...'}
                    </h3>
                    <p className="text-sm text-slate-500 max-w-sm mx-auto">
                      {status === 'initializing'
                        ? 'Downloading the local audio extraction engine (approx. 30MB). This only happens once.'
                        : status === 'extracting' 
                        ? 'Processing video locally to save bandwidth. This might take a moment depending on the video length.'
                        : status === 'uploading'
                        ? 'Sending the extracted audio to the server for processing.'
                        : 'Audio uploaded successfully! AI is now generating your highly accurate transcription.'}
                    </p>
                  </div>

                  {status !== 'initializing' && (
                    <div className="w-full max-w-md bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <motion.div 
                        className="bg-emerald-500 h-2.5 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ ease: "linear", duration: 0.2 }}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {status === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-emerald-100 rounded-full">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900">Transcription Complete</h3>
                      <p className="text-xs text-slate-500 truncate max-w-[200px] sm:max-w-xs">{file?.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleCopy}
                      className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Copy to clipboard"
                    >
                      {copied ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={reset}
                      className="text-sm font-medium text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors"
                    >
                      Transcribe Another
                    </button>
                  </div>
                </div>
                <div className="p-6 bg-white overflow-y-auto max-h-[60vh]">
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap font-serif text-lg">
                    {transcription}
                  </p>
                </div>
              </motion.div>
            )}

            {status === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-50 rounded-2xl border border-red-100 p-8 text-center"
              >
                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className="p-3 bg-red-100 rounded-full">
                    <AlertCircle className="w-8 h-8 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-red-900">Transcription Failed</h3>
                    <p className="text-sm text-red-700 mt-1 max-w-md mx-auto">{error}</p>
                  </div>
                  <button
                    onClick={reset}
                    className="mt-4 px-6 py-2 bg-white border border-red-200 text-red-700 font-medium rounded-xl hover:bg-red-50 transition-colors shadow-sm"
                  >
                    Try Again
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
