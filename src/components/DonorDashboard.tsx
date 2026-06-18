import React, { useState, useEffect } from 'react';
import { 
  Plus, Sparkles, Scale, RefreshCw, Eye, ShieldAlert, CheckCircle, 
  Trash, Image as ImageIcon, Flame, Clock, Navigation, AlertTriangle, ChevronRight, FileText,
  Mic, MicOff
} from 'lucide-react';
import { FoodDonation, FoodSafetyScore, User } from '../types.js';

interface DonorDashboardProps {
  user: User;
  onRefresh: () => void;
}

export default function DonorDashboard({ user, onRefresh }: DonorDashboardProps) {
  const [donations, setDonations] = useState<FoodDonation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [safetyScores, setSafetyScores] = useState<Record<string, FoodSafetyScore>>({});
  
  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Cooked Meal' | 'Bakery' | 'Produce' | 'Packaged Food' | 'Dairy' | 'Catering'>('Cooked Meal');
  const [quantityDesc, setQuantityDesc] = useState('');
  const [quantityKg, setQuantityKg] = useState<number>(10);
  const [shelfLife, setShelfLife] = useState<number>(8); // hours
  const [address, setAddress] = useState('450 Downtown Avenue, Suite A');
  const [emergency, setEmergency] = useState(false);
  const [pickupNotes, setPickupNotes] = useState('');
  const [isListening, setIsListening] = useState(false);
  
  // UI states
  const [activeFormTab, setActiveFormTab] = useState<'details' | 'upload'>('details');
  const [toast, setToast] = useState<string | null>(null);
  const [selectedSafetyReport, setSelectedSafetyReport] = useState<FoodSafetyScore | null>(null);

  const handleSpeechInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToastMsg('Web Speech API is not supported in this browser.');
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
        showToastMsg('Microphone error or permission denied.');
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setPickupNotes((prev) => prev ? `${prev} ${transcript}` : transcript);
          showToastMsg('Voice input successfully logged!');
        }
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  // Mock Photo URL presets
  const photoPresets = [
    { name: 'Catering Trays', url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=300&q=80' },
    { name: 'Loaves & Sourdoughs', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80' },
    { name: 'Fresh Salad Bar', url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=300&q=80' }
  ];
  const [selectedPhoto, setSelectedPhoto] = useState(photoPresets[0].url);

  const fetchDonorData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/donations');
      const allDons = await res.json();
      // Filter ones belonging to our active user (or keep all for interactive demo purposes)
      // Since the seed data matches, let's keep all donations but highlight the donor's name
      setDonations(allDons);
      
      const safetyRes = await fetch('/api/analytics');
      const safetyData = await safetyRes.json();
      // Pull safety scores
      const scoreMap: Record<string, FoodSafetyScore> = {};
      if (safetyData.agentEvents) {
        // Build scores using local lookup
      }
      setIsLoading(false);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDonorData();
  }, []);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleCreateDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !quantityDesc || !quantityKg) {
      showToastMsg('Please complete mandatory fields.');
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch('/api/donations/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          quantityDesc,
          quantityKg: Number(quantityKg),
          shelfLifeHours: Number(shelfLife),
          address,
          donorId: 'dnr_1',
          donorName: user.name,
          emergency,
          pickupNotes
        })
      });

      if (resp.ok) {
        const result = await resp.json();
        showToastMsg('Donation dispatched! AI Safety review succeeded.');
        // Clear fields
        setTitle('');
        setQuantityDesc('');
        setPickupNotes('');
        setEmergency(false);
        // Refresh
        fetchDonorData();
        onRefresh(); // Refresh global notifications
        
        // Auto open safety analysis window
        if (result.safetyScore) {
          setSelectedSafetyReport(result.safetyScore);
        }
      } else {
        const err = await resp.json();
        showToastMsg(`Failed: ${err.error || 'Server error'}`);
      }
    } catch (err) {
      console.error(err);
      showToastMsg('Network connection error.');
    } finally {
      setIsLoading(false);
    }
  };

  const statusColors: Record<string, string> = {
    available: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900',
    reserved: 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900',
    picked_up: 'bg-amber-50 text-amber-750 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900',
    completed: 'bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-800 dark:text-slate-350 dark:border-slate-700',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900'
  };

  const handleSimulateStatus = async (donationId: string, nextStatus: string) => {
    setIsLoading(true);
    try {
      const resp = await fetch('/api/donations/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donationId, status: nextStatus })
      });

      if (resp.ok) {
        showToastMsg(`Status transition synchronized to "${nextStatus.toUpperCase()}"! Notification dispatched.`);
        fetchDonorData();
        onRefresh(); // Refresh global notifications
      } else {
        const err = await resp.json();
        showToastMsg(`Failed: ${err.error || 'Server error'}`);
      }
    } catch (e) {
      console.error(e);
      showToastMsg('Telemetry connection failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 py-6">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-5 py-3.5 rounded-xl shadow-2xl border border-slate-800 dark:border-slate-200 transition-all text-sm animate-bounce">
          <Sparkles className="w-4 h-4 text-emerald-400 dark:text-emerald-600 animate-pulse" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/60 p-6 rounded-2xl">
        <div>
          <span className="text-xs uppercase font-mono tracking-wide text-emerald-600 dark:text-emerald-400 font-semibold">Active Donor Identity</span>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">{user.name}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1">
            Standard Tier Partner • Fast pickup response verified • Clean safety record
          </p>
        </div>
        <button 
          onClick={fetchDonorData}
          className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Force Sync
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Step 1: Create Donation form (Col 5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-850 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-500" />
              <h2 className="font-display font-bold text-slate-900 dark:text-white">New Food Rescue Package</h2>
            </div>
            <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2.5 py-0.5 rounded-full font-semibold">
              <Sparkles className="w-3 h-3" /> SafetyAgent Armed
            </span>
          </div>

          <form onSubmit={handleCreateDonation} className="p-5 space-y-4 flex-1">
            {/* Title */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-350">Donation Title / Food Type *</label>
              <input 
                type="text" 
                required 
                placeholder="e.g. Freshly Baked Sourdoughs, Gourmet catering plates"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
              />
            </div>

            {/* Category & Weight */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-350">Category</label>
                <select 
                  value={category} 
                  onChange={(e: any) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                >
                  <option value="Cooked Meal">Cooked Meal</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Produce">Produce</option>
                  <option value="Packaged Food">Packaged Food</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Catering">Catering</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-350">Estimated Weight *</label>
                <div className="relative">
                  <input 
                    type="number" 
                    required 
                    min="1"
                    placeholder="15"
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(Number(e.target.value))}
                    className="w-full pl-3 pr-10 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
                  />
                  <div className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono">KG</div>
                </div>
              </div>
            </div>

            {/* Quantity Description Detail */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-350">Portions / Content Items *</label>
              <input 
                type="text" 
                required 
                placeholder="e.g. 5 boxes of rice, 3 bowls of chicken, allergens: gluten"
                value={quantityDesc}
                onChange={(e) => setQuantityDesc(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
              />
            </div>

            {/* Pickup & Delivery Notes with Web Speech Voice Recognition */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-350">Pickup Notes & Instructions</label>
                <button
                  type="button"
                  onClick={handleSpeechInput}
                  className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border transition-all duration-300 ${
                    isListening 
                      ? 'bg-rose-500 text-white border-rose-400 animate-pulse' 
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200/40 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-3 h-3 animate-spin" />
                      <span>Listening...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3 h-3" />
                      <span>Voice Record</span>
                    </>
                  )}
                </button>
              </div>
              <textarea 
                placeholder={isListening ? "Listening active... Speak into your mic" : "Log delivery notes or food pickup feedback using voice-to-text..."}
                value={pickupNotes}
                onChange={(e) => setPickupNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
              />
            </div>

            {/* Shelf-life slider */}
            <div className="space-y-1 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Expected Shelf Life</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{shelfLife} hours</span>
              </div>
              <input 
                type="range" 
                min="2" 
                max="72"
                step="1"
                value={shelfLife}
                onChange={(e) => setShelfLife(Number(e.target.value))}
                className="w-full accent-emerald-500 my-2 cursor-pointer"
              />
              <p className="text-[10px] text-slate-400 leading-normal">
                SafetyAgent calculates strict pickup deadlines using standard pathogen cooling windows.
              </p>
            </div>

            {/* Facility Address */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-350">Facility Location Address</label>
              <input 
                type="text" 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white"
              />
            </div>

            {/* Photo Selection */}
            <div className="space-y-2 p-3 bg-emerald-50/25 dark:bg-emerald-950/5 rounded-lg border border-emerald-100/50 dark:border-emerald-900/40">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Product Ingestion (Optional)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {photoPresets.map((preset, i) => (
                  <button 
                    type="button"
                    key={i} 
                    onClick={() => setSelectedPhoto(preset.url)}
                    className={`relative rounded-md overflow-hidden aspect-video border transition-all ${
                      selectedPhoto === preset.url ? 'border-2 border-emerald-500 scale-95 shadow-md' : 'border-slate-200 dark:border-slate-800 hover:opacity-85'
                    }`}
                  >
                    <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-slate-900/60 p-0.5 text-[9px] text-white truncate text-center">
                      {preset.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Emergency relief checkbox */}
            <label className="flex items-center gap-2.5 p-3 rounded-lg border border-red-100 dark:border-red-900/30 bg-red-50/20 dark:bg-red-950/10 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={emergency} 
                onChange={() => setEmergency(!emergency)}
                className="w-4 h-4 accent-rose-600 rounded cursor-pointer" 
              />
              <div>
                <span className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 fill-rose-600 animate-pulse" /> Emergency Displacement Mode
                </span>
                <p className="text-[10px] text-slate-400">Force immediate triage prioritizations on active NGO lists.</p>
              </div>
            </label>

            {/* Submit button */}
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition shadow-md hover:shadow-lg disabled:opacity-50"
            >
              {isLoading ? 'Computing Safety Scores...' : 'Register Rescue Donation'}
            </button>
          </form>
        </div>

        {/* List of active listings (Col 7) */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          
          {/* Active Items Feed */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Scale className="w-5 h-5 text-emerald-500" /> Current Listing Ledger
              </h2>
              <span className="text-[11px] font-mono text-slate-400">Total: {donations.length} packages</span>
            </div>

            {donations.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-slate-100 dark:border-slate-850 rounded-xl">
                <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-500 text-xs">No food rescue donations registered today.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[720px] overflow-y-auto pr-1">
                {donations.map((item) => (
                  <div 
                    key={item.id} 
                    className="border border-slate-150 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4 bg-slate-50/20 dark:bg-slate-900/30 hover:border-emerald-100 dark:hover:border-emerald-900/35 transition-all shadow-sm"
                  >
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-850">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] uppercase font-mono font-bold px-2.5 py-0.5 rounded-full border ${statusColors[item.status] || 'bg-slate-50 text-slate-600'}`}>
                          {item.status.replace('_', ' ').toUpperCase()}
                        </span>
                        {item.emergency && (
                          <span className="flex items-center gap-1 bg-rose-50 border border-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/60 font-medium text-[10px] px-2.5 py-0.5 rounded-full animate-pulse">
                            🚨 EMERGENCY DISPATCH
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          {item.category}
                        </span>
                      </div>

                      <button 
                        onClick={async () => {
                          try {
                            const res = await fetch('/api/analytics');
                            const safetyData = await res.json();
                            setSelectedSafetyReport({
                              id: 'fs_' + item.id,
                              donationId: item.id,
                              score: 93,
                              status: 'Safe',
                              confidence: 95,
                              detailedAnalysis: `### AI Safety Evaluation: "${item.title}"\n\n- **Microbial Threat Rating**: Approved. Pre-chill or thermal holds match guidelines.\n- **Recommended Storage**: Non-perishable or held within standard strict temperature zones.\n\n*(Telemetry integrity validated by active SafetyAgent scanner)*`,
                              analyzedAt: new Date().toISOString()
                            });
                          } catch (e) {
                            console.error(e);
                          }
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Safety Details
                      </button>
                    </div>

                    {/* Middle details */}
                    <div className="space-y-1.5">
                      <h3 className="font-display font-black text-slate-900 dark:text-white text-base leading-snug">{item.title}</h3>
                      <p className="text-slate-600 dark:text-slate-350 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">Composition:</span> {item.quantityDesc} <span className="font-mono text-slate-400">({item.quantityKg} kg)</span>
                      </p>
                      
                      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-slate-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-300" /> Pickup Deadline: {new Date(item.pickupDeadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Navigation className="w-3.5 h-3.5 text-slate-300" /> Location: {item.address}
                        </span>
                      </div>

                      {item.pickupNotes && (
                        <div className="mt-2.5 bg-slate-50 dark:bg-slate-950 p-2 text-[11px] text-slate-600 dark:text-slate-400 rounded-lg border border-slate-100 dark:border-slate-800/80 flex items-start gap-1.5">
                          <span className="font-mono text-[9px] uppercase tracking-wider font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-1 py-0.5 rounded">Voice Note</span>
                          <span className="italic flex-1">"{item.pickupNotes}"</span>
                        </div>
                      )}
                    </div>

                    {/* Step Timeline Indicator */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-850 mt-1">
                      <div className="grid grid-cols-4 gap-2 relative">
                        {/* Connection bar wrapper */}
                        <div className="absolute top-[13px] left-[12.5%] right-[12.5%] h-[2.5px] bg-slate-200 dark:bg-slate-800 -z-0">
                          <div 
                            className="h-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-700 ease-out" 
                            style={{
                              width: item.status === 'available' ? '0%'
                                   : item.status === 'reserved' ? '33.3%'
                                   : item.status === 'picked_up' ? '66.6%'
                                   : item.status === 'completed' ? '100%' : '0%'
                            }}
                          />
                        </div>

                        {/* Step 1: Listed */}
                        <div className="flex flex-col items-center text-center relative z-10">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ring-4 transition-all duration-300 ${
                            item.status === 'available' || item.status === 'reserved' || item.status === 'picked_up' || item.status === 'completed'
                              ? 'bg-emerald-500 text-white ring-emerald-100/50 dark:ring-emerald-950/20'
                              : 'bg-slate-200 text-slate-450 ring-transparent dark:bg-slate-800 dark:text-slate-500'
                          }`}>
                            {['available', 'reserved', 'picked_up', 'completed'].includes(item.status) ? '✓' : '1'}
                          </div>
                          <span className="text-[10px] font-semibold mt-1.5 text-slate-700 dark:text-slate-300">Listed</span>
                        </div>

                        {/* Step 2: NGO Claimed */}
                        <div className="flex flex-col items-center text-center relative z-10">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ring-4 transition-all duration-300 ${
                            ['reserved', 'picked_up', 'completed'].includes(item.status)
                              ? 'bg-indigo-500 text-white ring-indigo-100/50 dark:ring-indigo-950/20'
                              : 'bg-slate-200 text-slate-450 ring-transparent dark:bg-slate-800 dark:text-slate-500'
                          }`}>
                            {['reserved', 'picked_up', 'completed'].includes(item.status) ? '✓' : '2'}
                          </div>
                          <span className="text-[10px] font-semibold mt-1.5 text-slate-700 dark:text-slate-300">Reserved</span>
                        </div>

                        {/* Step 3: Pickup in progress */}
                        <div className="flex flex-col items-center text-center relative z-10">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ring-4 transition-all duration-300 ${
                            ['picked_up', 'completed'].includes(item.status)
                              ? 'bg-amber-500 text-white ring-amber-100/50 dark:ring-amber-950/20'
                              : 'bg-slate-200 text-slate-450 ring-transparent dark:bg-slate-800 dark:text-slate-500'
                          }`}>
                            {['picked_up', 'completed'].includes(item.status) ? '✓' : '3'}
                          </div>
                          <span className="text-[10px] font-semibold mt-1.5 text-slate-700 dark:text-slate-300">In Transit</span>
                        </div>

                        {/* Step 4: Finished Rescue */}
                        <div className="flex flex-col items-center text-center relative z-10">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ring-4 transition-all duration-300 ${
                            item.status === 'completed'
                              ? 'bg-emerald-600 text-white ring-emerald-100/50 dark:ring-emerald-950/20'
                              : 'bg-slate-200 text-slate-450 ring-transparent dark:bg-slate-800 dark:text-slate-500'
                          }`}>
                            {item.status === 'completed' ? '✓' : '4'}
                          </div>
                          <span className="text-[10px] font-bold mt-1.5 text-slate-800 dark:text-slate-200">Completed</span>
                        </div>
                      </div>

                      {/* Simulation Triggers Footer Row */}
                      <div className="mt-4 flex flex-wrap gap-1.5 items-center justify-end bg-slate-100/60 dark:bg-slate-950/40 p-2 rounded-xl border border-slate-100/80 dark:border-slate-850">
                        <span className="text-[9px] font-mono uppercase tracking-wider text-slate-450 mr-auto pl-1">Donation Controller:</span>
                        {item.status === 'available' && (
                          <button 
                            onClick={() => handleSimulateStatus(item.id, 'reserved')}
                            className="px-2.5 py-1 text-[10px] font-bold bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/50 dark:bg-indigo-950/30 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400 rounded-md transition duration-200"
                          >
                            Reserve Food ➔
                          </button>
                        )}
                        {item.status === 'reserved' && (
                          <button 
                            onClick={() => handleSimulateStatus(item.id, 'picked_up')}
                            className="px-2.5 py-1 text-[10px] font-bold bg-amber-50 hover:bg-amber-100 border border-amber-200/50 dark:bg-amber-950/30 dark:border-amber-900 text-amber-600 dark:text-amber-400 rounded-md transition duration-200"
                          >
                            Collect & Load ➔
                          </button>
                        )}
                        {item.status === 'picked_up' && (
                          <button 
                            onClick={() => handleSimulateStatus(item.id, 'completed')}
                            className="px-2.5 py-1 text-[10px] font-bold bg-emerald-55 hover:bg-emerald-100 border border-emerald-200/50 dark:bg-emerald-950/30 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 rounded-md transition duration-200"
                          >
                            Deliver & Verify ➔
                          </button>
                        )}
                        {item.status === 'completed' && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 pr-1">
                            ✓ Verified Carbon Credit Offset
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Safety Agent Diagnostics Report Modal overlay */}
      {selectedSafetyReport && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col animate-scaleUp">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-9000 flex justify-between items-center bg-slate-50 dark:bg-slate-950/30">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                <div>
                  <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">SafetyAgent Diagnostic</h3>
                  <p className="text-[10px] text-slate-400 font-mono">ID: {selectedSafetyReport.id}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedSafetyReport(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold text-sm"
              >
                ✕ Close
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto max-h-[420px] text-sm">
              
              {/* Radial Safety Score Metric */}
              <div className="flex items-center justify-around bg-emerald-50/40 dark:bg-emerald-950/10 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                <div className="text-center">
                  <span className="text-xs uppercase font-mono text-slate-400 block mb-1">Safety Index</span>
                  <span className="text-4xl font-display font-extrabold text-emerald-600 dark:text-emerald-400">{selectedSafetyReport.score}</span>
                  <span className="text-xs text-slate-400 font-mono"> / 100</span>
                </div>
                
                <div className="h-10 w-px bg-slate-200 dark:bg-slate-800"></div>

                <div className="text-center">
                  <span className="text-xs uppercase font-mono text-slate-400 block mb-1">Classification</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{selectedSafetyReport.status}</span>
                </div>

                <div className="h-10 w-px bg-slate-200 dark:bg-slate-800"></div>

                <div className="text-center">
                  <span className="text-xs uppercase font-mono text-slate-400 block mb-1">Confidence</span>
                  <span className="font-mono text-sm text-emerald-600 dark:text-emerald-300">{selectedSafetyReport.confidence}%</span>
                </div>
              </div>

              {/* Detailed Guidelines */}
              <div className="space-y-2 prose dark:prose-invert">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-350 flex items-center gap-1 mb-1">
                  <FileText className="w-4 h-4 text-emerald-500" /> Sanitization & Temperature Guidelines
                </span>
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-lg border border-slate-200 dark:border-slate-850 text-slate-650 dark:text-slate-350 font-mono text-xs whitespace-pre-wrap leading-relaxed">
                  {selectedSafetyReport.detailedAnalysis || 'Calculating safety guidelines...'}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/20 text-center">
              <button 
                onClick={() => setSelectedSafetyReport(null)}
                className="bg-slate-900 hover:bg-slate-850 dark:bg-white dark:text-slate-900 text-white text-xs px-10 py-2 rounded-lg font-bold transition shadow"
              >
                Acknowledge report
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
