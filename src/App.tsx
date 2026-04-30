/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/*
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, createContext, useContext } from 'react';
import { onAuthStateChanged, User, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db, handleFirestoreError, OperationType } from './lib/firebase';
import { UserProfile, UserRole } from './types';
import { AlertCircle, LogIn, LogOut, Shield, MapPin, Wind, Route, Megaphone, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AlertList from './components/AlertList';
import PostAlert from './components/PostAlert';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true, isAdmin: false });

export const useAuth = () => useContext(AuthContext);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Fetch profile
        const userDocRef = doc(db, 'users', user.uid);
        try {
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
             // Optional: Check if existing user should be upgraded to admin
             const existingProfile = userDoc.data() as UserProfile;
             if (user.email === 'malik034851@gmail.com' && existingProfile.role !== 'admin') {
               await setDoc(userDocRef, { role: 'admin' }, { merge: true });
               setProfile({ ...existingProfile, role: 'admin' });
             } else {
               setProfile(existingProfile);
             }
          } else {
            // Create initial profile
            const isBootstrapAdmin = user.email === 'malik034851@gmail.com';
            const newProfile: UserProfile = {
              uid: user.uid,
              email: user.email!,
              role: isBootstrapAdmin ? 'admin' : 'user',
              displayName: user.displayName || 'Anonymous',
              createdAt: serverTimestamp(),
            };
            await setDoc(userDocRef, newProfile);
            setProfile(newProfile);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => auth.signOut();

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin }}>
      <div className="min-h-screen bg-[#F5F5F0] text-[#1A1A1A] font-sans selection:bg-[#E6E6A0]">
        {/* Navigation */}
        <nav className="border-b border-[#1A1A1A]/10 bg-white sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-[#1A1A1A] p-2 rounded-lg text-white">
                <Bell size={20} />
              </div>
              <h1 className="font-serif font-bold text-xl tracking-tight">GB Pulse</h1>
            </div>

            <div className="flex items-center gap-4">
              {!user ? (
                <button
                  onClick={handleLogin}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors text-sm font-medium"
                >
                  <LogIn size={16} />
                  Sign In
                </button>
              ) : (
                <div className="flex items-center gap-4">
                  {isAdmin && (
                    <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-red-600 bg-red-50 px-2 py-1 rounded">
                      <Shield size={12} />
                      Admin
                    </span>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 rounded-full border border-[#1A1A1A]/10 hover:bg-gray-100 transition-colors text-sm font-medium"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-4 py-12">
          {/* Hero Section */}
          <section className="mb-12">
            <h2 className="font-serif text-5xl md:text-7xl font-bold mb-4 tracking-tighter leading-none">
              Stay Aware.<br />
              <span className="italic text-[#1A1A1A]/40 font-normal">Stay Safe.</span>
            </h2>
            <p className="max-w-xl text-[#1A1A1A]/60 leading-relaxed">
              Real-time situational awareness for Gilgit Baltistan. Updates on road closures, weather, and regional events.
            </p>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Feed Section */}
            <div className="lg:col-span-2 space-y-8">
              {isAdmin && (
                <div className="bg-white p-6 rounded-3xl border border-[#1A1A1A]/10 shadow-sm">
                  <h3 className="font-serif text-2xl font-bold mb-4 flex items-center gap-2">
                    <Megaphone size={24} className="text-red-500" />
                    Post New Update
                  </h3>
                  <PostAlert />
                </div>
              )}
              
              <AlertList />
            </div>

            {/* Sidebar info */}
            <aside className="space-y-8">
              <div className="bg-[#1A1A1A] text-white p-8 rounded-3xl sticky top-24">
                <h3 className="font-serif text-2xl mb-4 italic">Quick Status</h3>
                <div className="space-y-6">
                  <StatusItem icon={<Route size={20} />} label="KKH Status" status="Operational" color="text-green-400" />
                  <StatusItem icon={<MapPin size={20} />} label="Jaglot-Skardu" status="Partial Blockage" color="text-yellow-400" />
                  <StatusItem icon={<Wind size={20} />} label="Weather Alert" status="High" color="text-red-400" />
                </div>
                
                <div className="mt-12 pt-8 border-t border-white/10 uppercase text-[10px] tracking-[0.2em] font-bold text-white/40">
                  Data updated in real-time<br />
                  Verified sources only
                </div>
              </div>
              
              <div className="bg-white p-8 rounded-3xl border border-[#1A1A1A]/10">
                <h4 className="font-bold text-sm uppercase tracking-wider mb-4 opacity-50 flex items-center gap-2">
                  <Globe size={16} className="text-blue-500" />
                  Verified Sources
                </h4>
                <div className="space-y-4">
                  <SourceItem name="GB Rescue 1122" handle="@Rescue1122GB" />
                  <SourceItem name="NHMP KKH" handle="@NHMPofficial" />
                  <SourceItem name="Pak Weather" handle="@Pak_Weather" />
                </div>
              </div>
              
              <div className="bg-white p-8 rounded-3xl border border-[#1A1A1A]/10">
                <h4 className="font-bold text-sm uppercase tracking-wider mb-4 opacity-50">Important Contacts</h4>
                <div className="space-y-3 text-sm">
                  <p className="flex justify-between border-b border-gray-50 pb-2">
                    <span>Police Emergency</span>
                    <span className="font-mono font-bold">15</span>
                  </p>
                  <p className="flex justify-between border-b border-gray-50 pb-2">
                    <span>Rescue 1122</span>
                    <span className="font-mono font-bold">1122</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Tourism Helpline</span>
                    <span className="font-mono font-bold">1422</span>
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </main>
        
        <footer className="border-t border-[#1A1A1A]/10 py-12 mt-24">
          <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between gap-8 items-start md:items-center">
            <div>
              <h1 className="font-serif font-bold text-2xl">GB Pulse</h1>
              <p className="text-xs uppercase tracking-widest font-bold text-[#1A1A1A]/30 mt-1">Community Awareness Project</p>
            </div>
            <div className="text-sm text-[#1A1A1A]/40 flex gap-8">
              <a href="#" className="hover:text-[#1A1A1A]">Privacy</a>
              <a href="#" className="hover:text-[#1A1A1A]">Terms</a>
              <a href="#" className="hover:text-[#1A1A1A]">Contact</a>
            </div>
          </div>
        </footer>
      </div>
    </AuthContext.Provider>
  );
}

function StatusItem({ icon, label, status, color }: { icon: React.ReactNode, label: string, status: string, color: string }) {
  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
        {icon}
        <span className="text-sm">{label}</span>
      </div>
      <span className={`text-sm font-bold ${color}`}>{status}</span>
    </div>
  );
}

function SourceItem({ name, handle }: { name: string, handle: string }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-bold">{name}</p>
        <p className="text-[10px] opacity-40">{handle}</p>
      </div>
      <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-white">
        <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"></path></svg>
      </div>
    </div>
  );
}
