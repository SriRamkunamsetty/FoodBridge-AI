import React, { useState, useEffect } from 'react';
import { 
  Flame, HelpCircle, Shield, LogOut, Sun, Moon, Sparkles, LogIn, UserPlus, 
  User, CheckCircle, Bell, ArrowRight, ShieldCheck, Heart 
} from 'lucide-react';

// Subcomponents import
import AboutView from './components/AboutView.tsx';
import DonorDashboard from './components/DonorDashboard.tsx';
import NgoDashboard from './components/NgoDashboard.tsx';
import VolunteerDashboard from './components/VolunteerDashboard.tsx';
import AdminDashboard from './components/AdminDashboard.tsx';

import { User as UserType } from './types.js';

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  
  // Navigation states
  const [activeTab, setActiveTab] = useState<'portal' | 'dashboard' | 'specs'>('portal');
  
  // Theme state (Dark/Light Mode)
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  // Auth Form view togglers
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  
  // Loading & logs
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [globalRefreshCount, setGlobalRefreshCount] = useState(0);

  // Form states for Register
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<'donor' | 'ngo' | 'volunteer' | 'admin'>('donor');
  const [regPassword, setRegPassword] = useState('');
  const [regBusiness, setRegBusiness] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  // Form states for Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Set initial theme on launch
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark';
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } else {
      localStorage.setItem('theme', 'light');
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
  };

  const loadNotifications = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/notifications?userId=${currentUser.id}`);
      const data = await res.json();
      setNotifications(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [currentUser, globalRefreshCount]);

  const handleLogin = async (e: React.FormEvent, customCredentials?: { email: string }) => {
    if (e) e.preventDefault();
    setLoginError(null);
    const targetEmail = customCredentials ? customCredentials.email : loginEmail;
    
    if (!targetEmail) {
      setLoginError('Specify email credentials.');
      return;
    }

    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: 'demo' })
      });

      if (resp.ok) {
        const data = await resp.json();
        setCurrentUser(data.user);
        setAuthToken(data.token);
        setActiveTab('dashboard');
      } else {
        const err = await resp.json();
        setLoginError(err.error || 'Login failure');
      }
    } catch (err) {
      setLoginError('Error connecting to remote auth server.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName || !regEmail) {
      setRegError('Missing mandatory registration parameters.');
      return;
    }

    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          role: regRole,
          password: regPassword || 'demo',
          details: {
            businessType: regBusiness || 'restaurant',
            address: regAddress || '41 Main Ave',
            capacityPeople: 100
          }
        })
      });

      if (resp.ok) {
        const data = await resp.json();
        setCurrentUser(data.user);
        setAuthToken(data.token);
        setActiveTab('dashboard');
        // Clear fields
        setRegName('');
        setRegEmail('');
        setRegAddress('');
      } else {
        const err = await resp.json();
        setRegError(err.error || 'Registration failure.');
      }
    } catch (err) {
      setRegError('Exception during sign up processing.');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    setActiveTab('portal');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between selection:bg-emerald-200">
      
      {/* GLOBAL NAVBAR HEADER */}
      <header className="sticky top-0 z-35 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('portal')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md animate-pulse">
              <span className="font-display font-extrabold text-base">F</span>
            </div>
            <div>
              <span className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-1">
                FoodBridge AI <span className="text-[10px] bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 font-mono px-1.5 py-0.5 rounded font-semibold">SaaSCD</span>
              </span>
              <p className="text-[9px] text-slate-400 font-mono">Hunger Intelligence Loop</p>
            </div>
          </div>

          {/* Navigation links & user status */}
          <div className="flex items-center gap-4 text-sm font-semibold">
            
            <button 
              onClick={() => setActiveTab('portal')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm transition ${
                activeTab === 'portal' ? 'text-emerald-600 dark:text-emerald-400 bg-slate-100/50 dark:bg-slate-800/50' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Gateway Portal
            </button>

            <button 
              onClick={() => setActiveTab('specs')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm transition ${
                activeTab === 'specs' ? 'text-emerald-600 dark:text-emerald-400 bg-slate-100/50 dark:bg-slate-800/50' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              System Blueprints
            </button>

            {currentUser && (
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm transition ${
                  activeTab === 'dashboard' ? 'text-emerald-600 dark:text-emerald-400 bg-slate-100/50 dark:bg-slate-800/50' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                My Control Board ({currentUser.role.toUpperCase()})
              </button>
            )}

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block"></div>

            {/* Notification Drawer Trigger */}
            {currentUser && (
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-1 px-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 rounded-lg flex items-center gap-1 text-xs"
                >
                  <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-600 block"></span>
                  )}
                </button>

                {/* Notifications Panel overlay */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 bg-white dark:bg-slate-905 border border-slate-200 dark:border-slate-800 rounded-xl max-w-sm w-72 p-3 shadow-2xl space-y-2.5 z-40 text-xs text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-900">
                    <div className="flex justify-between items-center pb-2 border-b border-light">
                      <span className="font-bold">Notifications Center</span>
                      <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-white">✕</button>
                    </div>
                    <div className="max-h-[220px] overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="text-center py-4 text-slate-400">All alerts verified. Safe holding patterns stable.</p>
                      ) : (
                        notifications.map(n => (
                          <div key={n.id} className="p-2 border border-slate-100 dark:border-slate-850 rounded hover:bg-slate-50/10">
                            <span className="block font-semibold text-slate-900 dark:text-white">{n.title}</span>
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mode Switcher */}
            <button 
              onClick={toggleTheme}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 rounded-lg transition"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

          </div>
        </div>
      </header>

      {/* CORE BODY WRAPPER */}
      <main className="flex-1">
        
        {/* VIEW 1: Gateway Portal */}
        {activeTab === 'portal' && (
          <div className="animate-fadeIn">
            {!currentUser ? (
              <div className="max-w-6xl mx-auto px-4 py-8 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                
                {/* Marketing Pitch copy (Col 7) */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-100 rounded-full text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/60 font-mono text-xs font-semibold">
                    <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" /> Direct Impact SaaS Initiative
                  </div>

                  <h1 className="font-display font-black text-4xl sm:text-6xl tracking-tight text-slate-950 dark:text-white leading-[1.1] max-w-2xl">
                    Deploying AI for Food Waste <span className="text-emerald-600 dark:text-emerald-400">Resiliency</span>
                  </h1>

                  <p className="text-slate-650 dark:text-slate-450 max-w-xl text-base sm:text-lg leading-relaxed font-normal">
                    Connect retail bakers, hoteliers, and culinary operators with nearby food pantries and active volunteers instantly. Built with server-side safety checks, predictive models, and real-time routing.
                  </p>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-3.5 border border-slate-200 dark:border-slate-800 rounded-2xl w-[170px]">
                      <div className="font-mono text-xl font-bold text-slate-900 dark:text-white">95%</div>
                      <div className="text-[10px] text-slate-400 leading-normal">Smart Matching Ratio verified</div>
                    </div>
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-3.5 border border-slate-200 dark:border-slate-800 rounded-2xl w-[170px]">
                      <div className="font-mono text-xl font-bold text-emerald-600">8.9T</div>
                      <div className="text-[10px] text-slate-400 leading-normal">Carbon reductions registered</div>
                    </div>
                  </div>
                </div>

                {/* Authentication card panel (Col 5) */}
                <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
                  
                  {/* Top quick credentials selector (Developer convenience) */}
                  <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100 rounded-2xl space-y-2">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block font-semibold">Demo Sandbox Quick-Access Accounts:</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'Donor', email: 'donor@foodbridge.org' },
                        { label: 'NGO', email: 'ngo@foodbridge.org' },
                        { label: 'Volunteer', email: 'volunteer@foodbridge.org' },
                        { label: 'Admin', email: 'admin@foodbridge.org' }
                      ].map((item) => (
                        <button
                          key={item.label}
                          onClick={(e) => handleLogin(e, { email: item.email })}
                          className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-emerald-400 text-[10px] text-center font-mono font-medium transition-all"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Form toggle buttons */}
                  <div className="flex border-b border-light pb-2">
                    <button 
                      onClick={() => setAuthView('login')}
                      className={`flex-1 text-center font-bold pb-2 text-sm border-b-2 transition ${
                        authView === 'login' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-400'
                      }`}
                    >
                      Login Credentials
                    </button>
                    <button 
                      onClick={() => setAuthView('register')}
                      className={`flex-1 text-center font-bold pb-2 text-sm border-b-2 transition ${
                        authView === 'register' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-400'
                      }`}
                    >
                      New SaaS Signup
                    </button>
                  </div>

                  {/* LOGIN PANEL */}
                  {authView === 'login' && (
                    <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
                      {loginError && <p className="text-xs font-semibold text-rose-500 font-mono">{loginError}</p>}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Register email address</label>
                        <input 
                          type="email" 
                          required 
                          placeholder="e.g. donor@foodbridge.org"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Secure Password</label>
                        <input 
                          type="password" 
                          required 
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                        />
                      </div>
                      <button 
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white dark:text-slate-900 text-white hover:opacity-90 font-bold transition text-xs flex items-center justify-center gap-1"
                      >
                        <LogIn className="w-4 h-4" /> Enter SaaS Management Center
                      </button>
                    </form>
                  )}

                  {/* SIGNUP PANEL */}
                  {authView === 'register' && (
                    <form onSubmit={handleRegister} className="space-y-4">
                      {regError && <p className="text-xs font-semibold text-rose-500 font-mono">{regError}</p>}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Brand/SaaS Name</label>
                          <input 
                            type="text" 
                            required 
                            placeholder="Johns Bakery"
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Email</label>
                          <input 
                            type="email" 
                            required 
                            placeholder="john@example.com"
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Account Role Classification</label>
                        <select
                          value={regRole}
                          onChange={(e: any) => setRegRole(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                        >
                          <option value="donor">Donor (Restaurant, Bakery, Hotel)</option>
                          <option value="ngo">NGO (Shelter, Homeless Soup Kitchen)</option>
                          <option value="volunteer">Volunteer Driver (Earn points, help region)</option>
                          <option value="admin">Platform Admin (Supervise global transactions)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Primary Location Address</label>
                        <input 
                          type="text" 
                          required 
                          placeholder="e.g. downtown main block avenue"
                          value={regAddress}
                          onChange={(e) => setRegAddress(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                        />
                      </div>

                      <button 
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition"
                      >
                        Initialize SaaS Registry Hook
                      </button>
                    </form>
                  )}
                </div>

              </div>
            ) : (
              // If user is already logged in, show elegant greeting CTA
              <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">Already Authorized</h2>
                  <p className="text-slate-500 text-sm mt-1">Hello, {currentUser.name}. You are logged in as a {currentUser.role.toUpperCase()}.</p>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setActiveTab('dashboard')}
                    className="flex-1 py-2 px-4 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs"
                  >
                    Go to Dashboard
                  </button>
                  <button 
                    onClick={handleLogout}
                    className="flex-1 py-2 px-4 rounded-xl border border-slate-250 text-slate-500 hover:text-rose-500 font-semibold text-xs"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: About Spec Blueprints tab */}
        {activeTab === 'specs' && (
          <AboutView />
        )}

        {/* VIEW 3: Main Dashboard context */}
        {activeTab === 'dashboard' && currentUser && (
          <div>
            {currentUser.role === 'donor' && (
              <DonorDashboard user={currentUser} onRefresh={() => setGlobalRefreshCount(p => p + 1)} />
            )}
            {currentUser.role === 'ngo' && (
              <NgoDashboard user={currentUser} onRefresh={() => setGlobalRefreshCount(p => p + 1)} />
            )}
            {currentUser.role === 'volunteer' && (
              <VolunteerDashboard user={currentUser} onRefresh={() => setGlobalRefreshCount(p => p + 1)} />
            )}
            {currentUser.role === 'admin' && (
              <AdminDashboard onRefresh={() => setGlobalRefreshCount(p => p + 1)} />
            )}
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="py-8 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-850 text-xs text-slate-400">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-center sm:text-left space-y-1">
            <span>© 2026 FoodBridge AI SaaS Security System. All rights reserved.</span>
            <p className="text-[10px] opacity-75 font-mono">Environment Status: Live Node Block • PORT: 3000</p>
          </div>
          <div className="flex gap-4 font-semibold text-slate-550">
            <span className="flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 animate-pulse" /> Resilient Communities
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
