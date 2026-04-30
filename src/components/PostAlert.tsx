import { useState } from 'react';
import { collection, addDoc, serverTimestamp, handleFirestoreError, OperationType, db } from '../lib/firebase';
import { useAuth } from '../App';
import { AlertCategory, AlertSeverity } from '../types';
import { Send, Loader2, Sparkles, Video, Globe } from 'lucide-react';
import { processRawReport } from '../services/aiManager';

export default function PostAlert() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [rawText, setRawText] = useState('');
  const [showAiHarvester, setShowAiHarvester] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'General' as AlertCategory,
    severity: 'Medium' as AlertSeverity,
    location: '',
    videoUrl: '',
    aiInsights: '',
  });

  const categories: AlertCategory[] = ['Road', 'Weather', 'Protest', 'General', 'Emergency'];
  const severities: AlertSeverity[] = ['Low', 'Medium', 'High', 'Critical'];

  const handleAiHarvester = async () => {
    if (!rawText.trim()) return;
    setAiProcessing(true);
    try {
      const structured = await processRawReport(rawText);
      setFormData(prev => ({
        ...prev,
        ...structured
      }));
      setShowAiHarvester(false);
      setRawText('');
    } catch (error) {
      console.error("AI Harvest failed:", error);
    } finally {
      setAiProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'alerts'), {
        ...formData,
        timestamp: serverTimestamp(),
        authorId: user.uid,
        authorEmail: user.email,
      });
      setFormData({
        title: '',
        content: '',
        category: 'General',
        severity: 'Medium',
        location: '',
        videoUrl: '',
        aiInsights: '',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'alerts');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          onClick={() => setShowAiHarvester(!showAiHarvester)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            showAiHarvester ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'
          }`}
        >
          <Sparkles size={16} />
          {showAiHarvester ? 'Close Smart Harvester' : 'Use Smart Harvester'}
        </button>
      </div>

      {showAiHarvester && (
        <div className="bg-purple-50 p-6 rounded-2xl border border-purple-200 animate-in fade-in slide-in-from-top-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-purple-600 mb-2">Paste Raw Social Media Report / News</label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="e.g. Someone on FB said KKH is closed due to landslide near Chilas, big rocks falling..."
            className="w-full px-4 py-3 rounded-xl border border-purple-200 focus:border-purple-500 outline-none transition-colors resize-none mb-3 bg-white"
            rows={3}
          />
          <button
            onClick={handleAiHarvester}
            disabled={aiProcessing || !rawText.trim()}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-purple-700 disabled:opacity-50 transition-all shadow-lg shadow-purple-200"
          >
            {aiProcessing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
            Analyze & Fill Form
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-widest opacity-50">Title</label>
            <input
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Headline"
              className="w-full px-4 py-3 rounded-xl border border-[#1A1A1A]/10 focus:border-[#1A1A1A] outline-none transition-colors font-medium"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-widest opacity-50">Location</label>
            <input
              required
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Area"
              className="w-full px-4 py-3 rounded-xl border border-[#1A1A1A]/10 focus:border-[#1A1A1A] outline-none transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-widest opacity-50">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as AlertCategory })}
              className="w-full px-4 py-3 rounded-xl border border-[#1A1A1A]/10 focus:border-[#1A1A1A] outline-none transition-colors appearance-none bg-white font-medium"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-widest opacity-50">Severity</label>
            <select
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value as AlertSeverity })}
              className="w-full px-4 py-3 rounded-xl border border-[#1A1A1A]/10 focus:border-[#1A1A1A] outline-none transition-colors appearance-none bg-white font-medium"
            >
              {severities.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-widest opacity-50 flex items-center gap-1">
            <Video size={12} /> Video URL (Optional)
          </label>
          <input
            value={formData.videoUrl}
            onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
            placeholder="YouTube link, Twitter/X post URL, etc."
            className="w-full px-4 py-3 rounded-xl border border-[#1A1A1A]/10 focus:border-[#1A1A1A] outline-none transition-colors"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-widest opacity-50">Details</label>
          <textarea
            required
            rows={4}
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Description..."
            className="w-full px-4 py-3 rounded-xl border border-[#1A1A1A]/10 focus:border-[#1A1A1A] outline-none transition-colors resize-none"
          />
        </div>

        {formData.aiInsights && (
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-widest text-purple-600 flex items-center gap-1">
              <Sparkles size={12} /> AI Insight / Advice
            </label>
            <textarea
              rows={2}
              value={formData.aiInsights}
              onChange={(e) => setFormData({ ...formData, aiInsights: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-purple-100 bg-purple-50/30 text-purple-900 outline-none transition-colors resize-none italic text-sm"
            />
          </div>
        )}

        <button
          disabled={loading}
          className="w-full py-4 rounded-2xl bg-[#1A1A1A] text-white font-bold uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2 hover:bg-[#1A1A1A]/90 disabled:opacity-50 transition-all shadow-xl shadow-[#1A1A1A]/10"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Send size={16} />}
          Publish Verified Alert
        </button>
      </form>
    </div>
  );
}
