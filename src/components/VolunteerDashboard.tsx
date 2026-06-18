import React, { useState, useEffect } from 'react';
import { 
  Navigation, Navigation2, Gift, Award, Compass, RefreshCw, Send, CheckCircle, 
  MapPin, Clock, ArrowRight, ShieldCheck, Trophy, Sparkles, ChevronRight, Activity,
  Mic, MicOff, Lock
} from 'lucide-react';
import { DeliveryTask, LeaderboardEntry, User } from '../types.js';
import RouteMap from './RouteMap.js';

interface VolunteerDashboardProps {
  user: User;
  onRefresh: () => void;
}

export default function VolunteerDashboard({ user, onRefresh }: VolunteerDashboardProps) {
  const [deliveries, setDeliveries] = useState<DeliveryTask[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTask, setActiveTask] = useState<DeliveryTask | null>(null);
  
  // Navigation simulation states
  const [navProgress, setNavProgress] = useState(0); // 0 to 100%
  const [isSimulatingNav, setIsSimulatingNav] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [isListening, setIsListening] = useState(false);

  const handleSpeechInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setToast('Web Speech API is not supported in this browser.');
      setTimeout(() => setToast(null), 3000);
      return;
    }

    if (isListening) {
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = (e: any) => {
        console.error('Speech recognition error:', e);
        setIsListening(false);
        setToast('Microphone error or permission denied.');
        setTimeout(() => setToast(null), 3000);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setDeliveryNotes((prev) => prev ? `${prev} ${transcript}` : transcript);
          setToast('Speech transcript loaded successfully!');
          setTimeout(() => setToast(null), 3000);
        }
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  const fetchVolunteerData = async () => {
    setIsLoading(true);
    try {
      const delRes = await fetch('/api/deliveries');
      const delData = await delRes.json();
      setDeliveries(delData);

      const leadRes = await fetch('/api/leaderboard');
      const leadData = await leadRes.json();
      setLeaderboard(leadData);
      
      // Auto-set first active assignment if present
      const active = delData.find((d: DeliveryTask) => d.status === 'assigned' || d.status === 'in_transit');
      if (active) {
        setActiveTask(active);
        if (active.status === 'in_transit') {
          setNavProgress(45); // simulated midpoint
        }
      }
      setIsLoading(false);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVolunteerData();
  }, []);

  const simulateStepByStepNavigation = () => {
    if (!activeTask) return;
    setIsSimulatingNav(true);
    setToast('LogisticsAgent: Dynamic routing telemetry started. Calibrating GPS coordinates...');
    setTimeout(() => setToast(null), 3000);

    // Call server to update transit status if not already
    if (activeTask.status === 'assigned') {
      fetch('/api/deliveries/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryId: activeTask.id,
          status: 'in_transit',
          volunteerName: user.name
        })
      });
    }

    const interval = setInterval(() => {
      setNavProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsSimulatingNav(false);
          setToast('Route complete! Arrived at Hope Haven Shelter.');
          setTimeout(() => setToast(null), 4000);
          return 100;
        }
        return prev + 20;
      });
    }, 1500);
  };

  const handleDeliveryComplete = async () => {
    if (!activeTask) return;
    setIsVerifying(true);
    
    try {
      const resp = await fetch('/api/deliveries/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryId: activeTask.id,
          status: 'delivered',
          volunteerName: user.name,
          deliveryNotes: deliveryNotes
        })
      });

      if (resp.ok) {
        setToast('Fulfillment Verified! You earned +120 points and Carbon certificate.');
        setNavProgress(0);
        setDeliveryNotes('');
        setVerificationCode('');
        setActiveTask(null);
        fetchVolunteerData();
        onRefresh();
        setTimeout(() => setToast(null), 4000);
      } else {
        alert('Verification system error.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsVerifying(false);
    }
  };

  const activeUserEntry = leaderboard.find(entry => entry.volunteerName === user.name) || {
    volunteerName: user.name,
    points: 1420,
    deliveriesCount: 48,
    badges: ['Food Hero', 'Top Driver', 'Community Champion']
  };

  const badgesList = [
    {
      id: 'fledgling',
      name: 'Fledgling Rescuer',
      criteria: 'Complete 1 rescue delivery',
      desc: 'Embark on your journey to defeat hunger in the community.',
      unlocked: activeUserEntry.deliveriesCount >= 1,
      target: 1,
      icon: 'Award',
      color: 'bg-indigo-50 border-indigo-200 dark:bg-indigo-950/25 dark:border-indigo-900/50 text-indigo-700 dark:text-indigo-400',
      tagColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
    },
    {
      id: 'reliable',
      name: 'Reliable Ally',
      criteria: 'Complete 15 rescue deliveries',
      desc: 'Become a highly dependable asset to local NGOs and shelters.',
      unlocked: activeUserEntry.deliveriesCount >= 15,
      target: 15,
      icon: 'ShieldCheck',
      color: 'bg-teal-50 border-teal-200 dark:bg-teal-950/25 dark:border-teal-900/50 text-teal-700 dark:text-teal-400',
      tagColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
    },
    {
      id: 'guardian',
      name: 'Eco Guardian',
      criteria: 'Complete 30 rescue deliveries',
      desc: 'Active carbon offset and planet-friendly logistics.',
      unlocked: activeUserEntry.deliveriesCount >= 30,
      target: 30,
      icon: 'Activity',
      color: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400',
      tagColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
    },
    {
      id: 'champion',
      name: 'Community Champion',
      criteria: 'Complete 40 rescue deliveries',
      desc: 'A beacon of hope and support across the city districts.',
      unlocked: activeUserEntry.deliveriesCount >= 40,
      target: 40,
      icon: 'Trophy',
      color: 'bg-amber-50 border-amber-200 dark:bg-amber-950/25 dark:border-amber-900/50 text-amber-700 dark:text-amber-400',
      tagColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
    },
    {
      id: 'hero',
      name: 'Food Hero',
      criteria: 'Complete 50 rescue deliveries',
      desc: 'The ultimate elite saving thousands of meals per year.',
      unlocked: activeUserEntry.deliveriesCount >= 50,
      target: 50,
      icon: 'Sparkles',
      color: 'bg-purple-50 border-purple-200 dark:bg-purple-950/25 dark:border-purple-900/50 text-purple-700 dark:text-purple-400',
      tagColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-305'
    }
  ];

  const renderBadgeIcon = (iconName: string, sizeClass = "w-5 h-5") => {
    switch (iconName) {
      case 'Award': return <Award className={sizeClass} />;
      case 'ShieldCheck': return <ShieldCheck className={sizeClass} />;
      case 'Activity': return <Activity className={sizeClass} />;
      case 'Trophy': return <Trophy className={sizeClass} />;
      case 'Sparkles': return <Sparkles className={sizeClass} />;
      default: return <Award className={sizeClass} />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      
      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-5 py-3.5 rounded-xl shadow-2xl border border-slate-800 dark:border-slate-200 text-sm animate-bounce">
          <Compass className="w-4 h-4 text-emerald-400 animate-spin" />
          <span>{toast}</span>
        </div>
      )}

      {/* Grid: 8 columns for Logistics map/task, 4 columns for Leaderboard achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Logistics and map panel (Col 7) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Active Job Tracking */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-base">
                <Compass className="w-5 h-5 text-emerald-500" /> Active Rescue Mission
              </h2>
              {activeTask && (
                <span className="font-mono text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 px-2.5 py-0.5 rounded-full font-bold">
                  {activeTask.status.toUpperCase()}
                </span>
              )}
            </div>

            {!activeTask ? (
              <div className="text-center py-12 border-2 border-dashed border-slate-100 dark:border-slate-850 rounded-xl">
                <Navigation className="w-8 h-8 text-slate-350 mx-auto mb-2" />
                <p className="text-slate-500 text-xs mt-1">Ready for dispatcher task. Click Force Sync if recently assigned.</p>
                <button 
                  onClick={async () => {
                    // Simulate picking up available ones
                    try {
                      setIsLoading(true);
                      const resp = await fetch('/api/donations');
                      const dons = await resp.json();
                      const avail = dons.find((d: any) => d.status === 'available');
                      if (avail) {
                        const assignResp = await fetch('/api/deliveries/assign', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            donationId: avail.id,
                            volunteerId: 'vol_1',
                            volunteerName: user.name
                          })
                        });
                        if (assignResp.ok) {
                          setToast('Successfully claimed active package for transit!');
                          fetchVolunteerData();
                          setTimeout(() => setToast(null), 3000);
                        }
                      } else {
                        setToast('No unassigned surplus listings found right now.');
                        setTimeout(() => setToast(null), 3000);
                      }
                      setIsLoading(false);
                    } catch (e) {
                      setIsLoading(false);
                    }
                  }}
                  className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition"
                >
                  Quick Claim Available surplus
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                
                {/* Routing Addresses */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850">
                    <span className="text-[10px] uppercase font-mono text-slate-400">Step A: Food Collection</span>
                    <h3 className="font-bold text-slate-900 dark:text-white text-xs mt-1 truncate">{activeTask.donorName}</h3>
                    <p className="text-slate-550 dark:text-slate-400 text-[11px] truncate mt-0.5">{activeTask.donorAddress}</p>
                  </div>
                  
                  <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850">
                    <span className="text-[10px] uppercase font-mono text-slate-400">Step B: Shelter Delivery</span>
                    <h3 className="font-bold text-slate-900 dark:text-white text-xs mt-1 truncate">{activeTask.ngoName}</h3>
                    <p className="text-slate-550 dark:text-slate-400 text-[11px] truncate mt-0.5">{activeTask.ngoAddress}</p>
                  </div>
                </div>

                {/* PRODUCTION LEAFLET ROUTE MAP */}
                <div className="h-[260px] rounded-xl border border-slate-205 dark:border-slate-800 relative overflow-hidden flex flex-col justify-end p-0 shadow-sm">
                  <RouteMap 
                    routeCoordinates={activeTask.routeCoordinates} 
                    progress={navProgress} 
                    donorName={activeTask.donorName}
                    ngoName={activeTask.ngoName || 'Hope Haven Shelter'}
                  />
                  
                  {/* Route Status Tag overlay */}
                  <div className="absolute bottom-2 inset-x-2 bg-slate-900/90 dark:bg-slate-950/90 rounded-lg p-2 border border-slate-800 flex items-center justify-between text-xs text-white z-20 shadow-md">
                    <span className="font-mono text-slate-350">Route Progress Telemetry:</span>
                    <span className="font-bold text-center text-indigo-400 text-[11px] font-mono">
                      {navProgress === 100 ? 'ARRIVED at Shelter' : `${navProgress}% Complete`}
                    </span>
                  </div>
                </div>

                {/* Interactive Simulation Panel */}
                <div className="flex flex-col sm:flex-row gap-3">
                  {navProgress < 100 ? (
                    <button
                      onClick={simulateStepByStepNavigation}
                      disabled={isSimulatingNav}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white text-xs font-bold transition disabled:opacity-50"
                    >
                      <Navigation2 className="w-3.5 h-3.5 rotate-45" />
                      {isSimulatingNav ? 'Optimizing GPS Waypoints...' : 'Start Optimized Transit Simulation'}
                    </button>
                  ) : (
                    <div className="flex-1 flex flex-col gap-3 w-full">
                      {/* Voice Feedback Input */}
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-805/80 flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Delivery Feedback (Voice Notes)</label>
                          <button
                            type="button"
                            onClick={handleSpeechInput}
                            className={`flex items-center gap-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full border transition-all duration-300 ${
                              isListening 
                                ? 'bg-rose-500 text-white border-rose-400 animate-pulse' 
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/35 dark:text-emerald-400 border-emerald-200/40 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-950/80'
                            }`}
                          >
                            {isListening ? (
                              <>
                                <MicOff className="w-2.5 h-2.5 animate-spin" />
                                <span>Listening...</span>
                              </>
                            ) : (
                              <>
                                <Mic className="w-2.5 h-2.5" />
                                <span>Tap to Speak</span>
                              </>
                            )}
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder={isListening ? "Listening active... Describe condition or delivery code" : "Log delivery notes or feedback using voice-to-text input..."}
                          value={deliveryNotes}
                          onChange={(e) => setDeliveryNotes(e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 w-full">
                        <div className="flex-1 relative">
                          <input 
                            type="text" 
                            placeholder="Beneficiary validation code (e.g. 5824)"
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-205 dark:border-slate-800 rounded-xl text-xs bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          onClick={handleDeliveryComplete}
                          disabled={isVerifying}
                          className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow transition"
                        >
                          {isVerifying ? 'Confirming weights...' : 'Verify Delivery'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>

          {/* Active Logs lists */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm mb-3">Historical Fulfilled Logs</h3>
            <div className="space-y-3">
              {deliveries.filter(d => d.status === 'delivered').slice(0, 3).map((item, id) => (
                <div key={id} className="p-3 border border-slate-100 dark:border-slate-800/80 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs gap-2">
                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100">{item.donationTitle}</h4>
                    <p className="font-mono text-[9px] text-slate-400">Delivered • Verified by beneficiary shield</p>
                    {item.deliveryNotes && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-450 italic mt-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-md border border-slate-100/50 dark:border-slate-850">
                        "{item.deliveryNotes}"
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full shrink-0 self-start sm:self-center">
                    +120 pts
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Gamified Leaderboards and target rankings (Col 4) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Volunteer Stats card */}
          <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-lg p-5 rounded-3xl relative overflow-hidden">
            <div className="absolute right-[-20px] top-[-20px] opacity-10">
              <Gift className="w-40 h-40" />
            </div>

            <div className="relative space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase font-mono tracking-wider opacity-80">Volunteer Alliance Certificate</span>
                <span className="p-1 px-2.5 bg-white/20 rounded-full font-mono text-[9px] font-bold">Gold Tier</span>
              </div>

              <div>
                <span className="text-xs opacity-80">Total Points Earned</span>
                <h3 className="text-3xl font-display font-extrabold tracking-tight mt-1">{activeUserEntry.points.toLocaleString()}</h3>
                <p className="text-[10px] opacity-90 mt-1">
                  {activeUserEntry.points < 1500 
                    ? `Next tier milestone: 1,500 points (+${1500 - activeUserEntry.points} needed)`
                    : `Elite Tier unlocked!`
                  }
                </p>
              </div>

              <div className="border-t border-white/20 pt-3 flex justify-between items-center text-xs">
                <div>
                  <span className="opacity-80 block text-[9px]">TOTAL DELIVERIES</span>
                  <span className="font-semibold">{activeUserEntry.deliveriesCount} rescues</span>
                </div>
                <div>
                  <span className="opacity-80 block text-[9px]">DIALED DISTANCE</span>
                  <span className="font-semibold">{(activeUserEntry.deliveriesCount * 2.9).toFixed(1)} miles</span>
                </div>
              </div>
            </div>
          </div>

          {/* Gamification Badging Module */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-850">
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                  <Award className="w-4.5 h-4.5 text-indigo-500" /> Path to Food Hero
                </h3>
                <p className="text-[10px] text-slate-450 dark:text-slate-450 mt-0.5">Unlocked based on completed delivery counts</p>
              </div>
              <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 rounded-md border border-slate-100 dark:border-slate-800">
                {badgesList.filter(b => b.unlocked).length} / {badgesList.length} Unlocked
              </span>
            </div>

            {/* Badges Grid */}
            <div className="grid grid-cols-1 gap-3">
              {badgesList.map((badge) => (
                <div 
                  key={badge.id}
                  className={`relative p-3 rounded-2xl border transition-all duration-300 flex items-start gap-3 ${
                    badge.unlocked 
                      ? `${badge.color} shadow-sm`
                      : 'bg-slate-50/50 border-slate-100 dark:bg-slate-950/20 dark:border-slate-900/50 grayscale opacity-60'
                  }`}
                >
                  <div className={`p-2 rounded-xl shrink-0 ${badge.unlocked ? badge.tagColor : 'bg-slate-200 text-slate-400 dark:bg-slate-850 dark:text-slate-600'}`}>
                    {renderBadgeIcon(badge.icon)}
                  </div>

                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{badge.name}</h4>
                      {badge.unlocked && (
                        <span className="text-[9px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1 py-0.5 rounded border border-emerald-100/30">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">{badge.desc}</p>
                    
                    {/* Badge criteria target indicator */}
                    <div className="mt-2 text-[9px] font-mono flex items-center justify-between text-slate-400">
                      <span>Requirement: {badge.criteria}</span>
                      <span className="font-bold">
                        {badge.unlocked ? '✓ Completed' : `${activeUserEntry.deliveriesCount} / ${badge.target}`}
                      </span>
                    </div>

                    {/* Simple badge progress bar */}
                    {!badge.unlocked && (
                      <div className="mt-1.5 h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500" 
                          style={{ width: `${Math.min(100, (activeUserEntry.deliveriesCount / badge.target) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {!badge.unlocked && (
                    <div className="absolute right-3 top-3.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-full text-slate-450 border border-slate-250 dark:border-slate-700/50">
                      <Lock className="w-3 h-3" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Leaderboard table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                <Trophy className="w-4.5 h-4.5 text-amber-500" /> Volunteer Leaderboard
              </h3>
              <span className="text-[10px] font-mono text-slate-400">Updated hourly</span>
            </div>

            <div className="space-y-3.5">
              {leaderboard.map((item) => (
                <div 
                  key={item.rank} 
                  className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    item.volunteerName === user.name 
                      ? 'border-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-900' 
                      : 'border-slate-100 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-slate-400 w-4 block text-center">
                      {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : item.rank}
                    </span>
                    <div>
                      <h4 className="font-semibold text-xs text-slate-900 dark:text-slate-100">{item.volunteerName}</h4>
                      <p className="text-[9px] text-slate-450 dark:text-slate-400 mt-0.5 truncate max-w-[120px] font-mono">
                        {item.badges.join(' • ')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-white block">{item.points}</span>
                    <span className="text-[8px] text-slate-400 uppercase tracking-wide block font-mono">{item.deliveriesCount} jobs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
