import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { UserProfile, UserRole } from './types';
import Navbar from './components/Navbar';
import AdminDashboard from './components/AdminDashboard';
import CustomerDashboard from './components/CustomerDashboard';
import { Loader2, LogIn, ShieldCheck, ShoppingCart, Zap, Phone, ArrowRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authMethod, setAuthMethod] = useState<'google' | 'phone'>('google');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [authStep, setAuthStep] = useState<'phone' | 'otp'>('phone');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [staySignedIn, setStaySignedIn] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Ensure persistence is set based on user preference
        try {
          const { setPersistence, browserLocalPersistence, browserSessionPersistence } = await import('firebase/auth');
          await setPersistence(auth, staySignedIn ? browserLocalPersistence : browserSessionPersistence);
        } catch (e) {
          console.error("Persistence error", e);
        }

        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setUser(userDoc.data() as UserProfile);
        } else {
          // New user setup
          const isAdmin = firebaseUser.email === "hridoykhan3042al@gmail.com";
          const newUser: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || undefined,
            phoneNumber: firebaseUser.phoneNumber || undefined,
            displayName: firebaseUser.displayName || firebaseUser.phoneNumber || 'Anonymous',
            photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
            role: isAdmin ? 'admin' : 'customer',
            createdAt: serverTimestamp()
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
          setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const setupRecaptcha = () => {
    try {
      if (!(window as any).recaptchaVerifier) {
        (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
          callback: () => {
            console.log('Recaptcha resolved');
          },
          'expired-callback': () => {
            console.log('Recaptcha expired');
            if ((window as any).recaptchaVerifier) {
              (window as any).recaptchaVerifier.clear();
              (window as any).recaptchaVerifier = null;
            }
          }
        });
      }
    } catch (error) {
      console.error('Recaptcha setup error:', error);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) return;
    
    setAuthLoading(true);
    setAuthError(null);
    setupRecaptcha();
    const appVerifier = (window as any).recaptchaVerifier;

    try {
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(confirmation);
      setAuthStep('otp');
    } catch (error: any) {
      console.error('Phone auth error:', error);
      
      if (error.code === 'auth/operation-not-allowed') {
        setAuthError('Phone authentication is not enabled in your Firebase Console. Please enable it in the "Authentication > Sign-in method" tab.');
      } else if (error.message?.includes('reCAPTCHA has already been rendered')) {
        if ((window as any).recaptchaVerifier) {
          (window as any).recaptchaVerifier.clear();
          (window as any).recaptchaVerifier = null;
        }
        setAuthError('Recaptcha error. Please try clicking "Send OTP" again.');
      } else {
        setAuthError(error.message || 'Failed to send OTP');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || !confirmationResult) return;

    setAuthLoading(true);
    setAuthError(null);
    try {
      await confirmationResult.confirm(otp);
    } catch (error: any) {
      console.error('OTP error:', error);
      setAuthError(error.message || 'Invalid OTP. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="animate-spin text-slate-900" size={48} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <div id="recaptcha-container"></div>
        <div className="flex-1 flex flex-col lg:flex-row">
          {/* Left Side - Hero */}
          <div className="flex-1 bg-slate-900 p-12 flex flex-col justify-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500 rounded-full blur-[120px]" />
              <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500 rounded-full blur-[120px]" />
            </div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative z-10 max-w-xl"
            >
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur px-4 py-2 rounded-full text-emerald-400 text-xs font-bold uppercase tracking-widest mb-8">
                <Zap size={14} />
                Now Live: Digital Assets Marketplace
              </div>
              <h1 className="text-6xl lg:text-8xl font-black text-white leading-[0.9] tracking-tighter mb-8">
                SELL YOUR <br />
                <span className="text-slate-500">DIGITAL</span> <br />
                CRAFT.
              </h1>
              <p className="text-xl text-slate-400 font-medium leading-relaxed mb-12">
                A professional platform for creators to sell PDFs, video courses, and digital assets with secure admin-controlled access.
              </p>
              
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <ShieldCheck className="text-emerald-500" size={20} />
                    Secure Access
                  </div>
                  <p className="text-sm text-slate-500">Admin approval system ensures content security.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <ShoppingCart className="text-indigo-500" size={20} />
                    Instant Library
                  </div>
                  <p className="text-sm text-slate-500">Access your approved purchases anytime, anywhere.</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Side - Login */}
          <div className="w-full lg:w-[480px] p-12 flex flex-col justify-center bg-white">
            <div className="max-w-sm mx-auto w-full">
              <div className="mb-12">
                <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-slate-200">
                  <ShoppingBag className="text-white" size={24} />
                </div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Welcome back.</h2>
                <p className="text-slate-500 font-medium">Sign in to access your digital library or manage the marketplace.</p>
              </div>

              {authError && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 font-medium"
                >
                  {authError}
                </motion.div>
              )}

                <div className="flex items-center gap-2 py-2">
                  <input 
                    type="checkbox" 
                    id="staySignedIn" 
                    checked={staySignedIn}
                    onChange={(e) => setStaySignedIn(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <label htmlFor="staySignedIn" className="text-sm font-medium text-slate-500 cursor-pointer select-none">
                    Stay signed in (Auto Login)
                  </label>
                </div>

                {authMethod === 'google' ? (
                  <>
                    <button
                      onClick={handleGoogleLogin}
                      className="w-full flex items-center justify-center gap-4 bg-white border-2 border-slate-100 py-4 rounded-2xl font-bold text-slate-900 hover:bg-slate-50 hover:border-slate-200 transition-all active:scale-[0.98] shadow-sm"
                    >
                      <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                      Continue with Google
                    </button>
                    <button
                      onClick={() => setAuthMethod('phone')}
                      className="w-full flex items-center justify-center gap-4 bg-slate-50 border-2 border-transparent py-4 rounded-2xl font-bold text-slate-600 hover:bg-slate-100 transition-all active:scale-[0.98]"
                    >
                      <Phone size={20} />
                      Login with Phone Number
                    </button>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900">Phone Authentication</h3>
                      <button 
                        onClick={() => {
                          setAuthMethod('google');
                          setAuthStep('phone');
                          setConfirmationResult(null);
                        }}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <AnimatePresence mode="wait">
                      {authStep === 'phone' ? (
                        <motion.form
                          key="phone-form"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          onSubmit={handlePhoneSubmit}
                          className="space-y-4"
                        >
                          <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Mobile Number</label>
                            <input
                              required
                              type="tel"
                              placeholder="+8801700000000"
                              value={phoneNumber}
                              onChange={e => setPhoneNumber(e.target.value)}
                              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-slate-900 outline-none transition-all font-medium"
                            />
                          </div>
                          <button
                            disabled={authLoading}
                            type="submit"
                            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {authLoading ? <Loader2 className="animate-spin" size={20} /> : (
                              <>
                                Send OTP
                                <ArrowRight size={18} />
                              </>
                            )}
                          </button>
                        </motion.form>
                      ) : (
                        <motion.form
                          key="otp-form"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          onSubmit={handleOtpSubmit}
                          className="space-y-4"
                        >
                          <div>
                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Enter 6-digit OTP</label>
                            <input
                              required
                              type="text"
                              maxLength={6}
                              placeholder="123456"
                              value={otp}
                              onChange={e => setOtp(e.target.value)}
                              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:border-slate-900 outline-none transition-all font-medium text-center text-2xl tracking-[1em]"
                            />
                          </div>
                          <button
                            disabled={authLoading}
                            type="submit"
                            className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {authLoading ? <Loader2 className="animate-spin" size={20} /> : (
                              <>
                                Verify & Login
                                <ShieldCheck size={18} />
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAuthStep('phone')}
                            className="w-full text-center text-sm font-bold text-slate-400 hover:text-slate-600"
                          >
                            Change Number
                          </button>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                )}

              <p className="mt-8 text-center text-xs text-slate-400 font-medium">
                By continuing, you agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main>
        {user.role === 'admin' ? <AdminDashboard /> : <CustomerDashboard />}
      </main>
      
      <footer className="py-12 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
            &copy; 2026 DigiMarket. Built for Creators.
          </p>
        </div>
      </footer>
    </div>
  );
}

function ShoppingBag(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
