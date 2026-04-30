import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, handleFirestoreError, OperationType, db } from '../lib/firebase';
import { Alert, AlertSeverity } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, MapPin, AlertTriangle, Info, ShieldAlert, Sparkles, Video, ExternalLink } from 'lucide-react';

export default function AlertList() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'alerts'), orderBy('timestamp', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const alertData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Alert[];
      setAlerts(alertData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'alerts');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-48 bg-gray-200 rounded-3xl" />
        ))}
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-[#1A1A1A]/10">
        <Info className="mx-auto mb-4 text-[#1A1A1A]/20" size={48} />
        <h3 className="font-serif text-xl font-bold opacity-40">No alerts at the moment</h3>
        <p className="text-[#1A1A1A]/40 text-sm">Everything seems quiet in the region.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <AnimatePresence mode="popLayout">
        {alerts.map((alert, index) => (
          <AlertCard key={alert.id} alert={alert} index={index} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function AlertCard({ alert, index }: { alert: Alert, index: number }) {
  const severityStyles = {
    Low: 'border-blue-100 bg-blue-50/30 text-blue-900',
    Medium: 'border-yellow-100 bg-yellow-50/30 text-yellow-900',
    High: 'border-orange-100 bg-orange-50/30 text-orange-900',
    Critical: 'border-red-100 bg-red-100 text-red-900',
  };

  const SeverityIcon = {
    Low: Info,
    Medium: AlertTriangle,
    High: ShieldAlert,
    Critical: AlertTriangle, // Default to triangle if missing
  }[alert.severity] || Info;

  const formatDate = (ts: any) => {
    if (!ts) return 'Just now';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const renderVideo = (url?: string) => {
    if (!url) return null;

    // Basic YouTube handling
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const vidId = url.split('v=')[1]?.split('&')[0] || url.split('/').pop();
      return (
        <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black mt-6">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube.com/embed/${vidId}`}
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }

    // Twitter / Generic URL Fallback
    return (
      <a 
        href={url} 
        target="_blank" 
        referrerPolicy="no-referrer"
        className="mt-6 flex items-center gap-3 p-4 rounded-2xl bg-[#1A1A1A]/5 hover:bg-[#1A1A1A]/10 transition-colors group/link"
      >
        <div className="p-3 bg-white rounded-xl shadow-sm text-[#1A1A1A]">
          <Video size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest opacity-40">External Media Attached</p>
          <p className="text-sm font-medium truncate opacity-70">{url}</p>
        </div>
        <ExternalLink size={14} className="opacity-0 group-hover/link:opacity-100 transition-opacity" />
      </a>
    );
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`p-8 rounded-[2rem] border ${severityStyles[alert.severity as AlertSeverity] || 'border-gray-100 bg-white'} shadow-sm`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
           <div className="p-2 bg-white rounded-xl shadow-sm text-current">
             <SeverityIcon size={18} />
           </div>
           <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">
             {alert.category} • {alert.severity}
           </span>
        </div>
        <span className="text-xs font-medium opacity-50 flex items-center gap-1 bg-white/40 px-2 py-1 rounded-full">
          <Calendar size={12} />
          {formatDate(alert.timestamp)}
        </span>
      </div>

      <h3 className="font-serif text-3xl md:text-4xl font-bold mb-4 leading-tight tracking-tight text-current">
        {alert.title}
      </h3>
      
      <p className="text-[#1A1A1A]/80 leading-relaxed mb-6 font-medium whitespace-pre-wrap">
        {alert.content}
      </p>

      {renderVideo(alert.videoUrl)}

      {alert.aiInsights && (
        <div className="mt-8 bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-current/10 relative overflow-hidden group/ai">
          <div className="relative z-10">
            <h4 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-60">
              <Sparkles size={12} className="text-purple-600" />
              AI Verified Context
            </h4>
            <p className="text-sm italic font-medium leading-relaxed">
              {alert.aiInsights}
            </p>
          </div>
          <Sparkles className="absolute -right-4 -bottom-4 opacity-[0.05] group-hover/ai:scale-110 transition-transform" size={100} />
        </div>
      )}

      <div className="mt-8 flex items-center justify-between">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm text-xs border border-[#1A1A1A]/5">
          <MapPin size={12} className="text-red-500" />
          <span className="font-bold uppercase tracking-wider opacity-70">{alert.location}</span>
        </div>
        
        <div className="flex -space-x-2">
          {[1,2].map(i => (
            <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-[8px] font-bold overflow-hidden shadow-sm">
              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${alert.authorId}${i}`} alt="avatar" />
            </div>
          ))}
          <div className="w-8 h-8 rounded-full border-2 border-white bg-[#1A1A1A] text-white flex items-center justify-center text-[8px] font-bold shadow-sm">
            GB
          </div>
        </div>
      </div>
    </motion.div>
  );
}

