import React, { useState, useEffect } from 'react';
import { 
  Building2, Users, Eye, Sparkles, FileDown, CheckSquare, 
  MapPin, Clock, Flame, RotateCw, Filter, Search, ShieldAlert, BadgeInfo 
} from 'lucide-react';
import { FoodDonation, User, NGO } from '../types.js';

interface NgoDashboardProps {
  user: User;
  onRefresh: () => void;
}

export default function NgoDashboard({ user, onRefresh }: NgoDashboardProps) {
  const [donations, setDonations] = useState<FoodDonation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Filtering states
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Custom beneficiary counter
  const [beneficiaryCount, setBeneficiaryCount] = useState<number>(120);
  const [isUpdatingCount, setIsUpdatingCount] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Focus Category state
  const [ngoInfo, setNgoInfo] = useState<NGO>({
    id: 'ngo_1',
    userId: 'usr_ngo_1',
    organizationName: 'Hope Haven Shelter',
    capacityPeople: 120,
    address: '82 Community Blvd, East Ward',
    focusCategory: 'homeless_shelter',
    verified: true
  });

  const fetchNgoData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/donations');
      const data = await res.json();
      setDonations(data);
      setIsLoading(false);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNgoData();
  }, []);

  const handleRequestDonation = async (itemId: string, itemTitle: string) => {
    try {
      const resp = await fetch('/api/donations/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donationId: itemId,
          ngoId: ngoInfo.id,
          ngoName: ngoInfo.organizationName
        })
      });

      if (resp.ok) {
        setToast(`Reservation request dispatched for: "${itemTitle}"`);
        fetchNgoData();
        onRefresh();
        setTimeout(() => setToast(null), 4000);
      } else {
        const err = await resp.json();
        alert(`Error booking item: ${err.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateBeneficiaries = (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingCount(true);
    setTimeout(() => {
      setIsUpdatingCount(false);
      setToast(`Beneficiary targets updated. MatchingAgent aligned score calculations.`);
      setTimeout(() => setToast(null), 4000);
    }, 1000);
  };

  // Helper calculation of compatibility match based on NGO capacity and item quantities
  const calculateDynamicMatchScore = (item: FoodDonation) => {
    // Dynamic matching formula based on quantity and user count
    const weightIdeal = beneficiaryCount * 0.25; // 0.25kg per beneficiary meal
    const difference = Math.abs(item.quantityKg - weightIdeal);
    const capacityRatio = Math.max(10, 100 - Math.round((difference / weightIdeal) * 50));
    return Math.min(99, capacityRatio + (item.category === 'Cooked Meal' ? 6 : 2));
  };

  // Filter listings
  const filteredDonations = donations.filter(d => {
    const matchesSearch = d.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.donorName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || d.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      
      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-5 py-3.5 rounded-xl shadow-2xl border border-slate-800 dark:border-slate-200 text-sm animate-bounce">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Profile & Beneficiary Metrics config row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        
        {/* NGO Info Card */}
        <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 rounded-lg">
                <Building2 className="w-5 h-5" />
              </span>
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Authenticated NGO Entity</span>
                <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white leading-tight">{ngoInfo.organizationName}</h2>
              </div>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
              <span className="font-semibold">Fulfillment Center:</span> {ngoInfo.address} • Certified Hub Tier • Verification: <span className="text-emerald-600 font-bold">ACTIVE</span>
            </p>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 mt-4 pt-4 flex gap-4 text-xs font-mono text-slate-400">
            <span>🛡️ Sentry health monitor: 100% OK</span>
            <span>📍 Region Sector: East Main</span>
          </div>
        </div>

        {/* Dynamic Match Configurer */}
        <div className="md:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5 mb-2">
              <Users className="w-4.5 h-4.5 text-emerald-500" /> Matching Compatibility Parameters
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-normal">
              Specify active beneficiary meal count. Our MatchingAgent leverages this value to dynamically recalculate alignment scores on newly posted listings.
            </p>
          </div>

          <form onSubmit={handleUpdateBeneficiaries} className="mt-4 flex items-center gap-3">
            <div className="relative flex-1">
              <input 
                type="number" 
                min="5" 
                max="1000"
                value={beneficiaryCount} 
                onChange={(e) => setBeneficiaryCount(Number(e.target.value))}
                className="w-full px-3 py-1.5 pl-8 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-white font-mono"
              />
              <Users className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
            <button 
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white font-bold text-xs transition whitespace-nowrap"
            >
              {isUpdatingCount ? 'Updating...' : 'Update Targets'}
            </button>
          </form>
        </div>

      </div>

      {/* Main Browse Feed and Matching Feed */}
      <div className="space-y-6">
        
        {/* Filters Panel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-950/45 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search food by provider or item name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent border-none text-xs focus:ring-0 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-mono">Category:</span>
            {['all', 'Cooked Meal', 'Bakery', 'Produce', 'Packaged Food', 'Dairy'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-xs rounded-lg border transition font-mono ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat.toUpperCase()}
              </button>
            ))}
            <button onClick={fetchNgoData} className="p-1 rounded hover:bg-slate-100 text-slate-500">
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Listings Grid */}
        {isLoading ? (
          <div className="text-center py-16">
            <Users className="w-8 h-8 text-emerald-500 animate-spin mx-auto mb-2" />
            <p className="text-slate-500 text-xs font-mono">Computing dynamic compatibility matrix...</p>
          </div>
        ) : filteredDonations.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900">
            <users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 text-xs">No active food rescue packages meet your filtering parameter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredDonations.map((item) => {
              const matchScore = calculateDynamicMatchScore(item);
              const isAvailable = item.status === 'available';

              return (
                <div 
                  key={item.id}
                  className={`bg-white dark:bg-slate-900 border rounded-2xl overflow-hidden transition-all duration-350 shadow-sm flex flex-col justify-between ${
                    !isAvailable ? 'opacity-80 border-slate-200 dark:border-slate-800' : 'border-slate-200 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-900/40 hover:-translate-y-0.5'
                  }`}
                >
                  
                  {/* Top segment with Compatibility Banner */}
                  <div className="p-5 space-y-4">
                    <div className="flex justify-between items-start gap-4">
                      
                      {/* Name & Provider details */}
                      <div>
                        <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-md">
                          {item.donorName}
                        </span>
                        <h3 className="font-display font-semibold text-slate-900 dark:text-white text-base leading-tight mt-1.5">{item.title}</h3>
                      </div>

                      {/* Matching score radial indicator */}
                      {isAvailable && (
                        <div className="text-right whitespace-nowrap bg-indigo-50/60 dark:bg-indigo-950/20 p-2.5 rounded-xl border border-indigo-100/50 dark:border-indigo-900/30 flex flex-col items-center">
                          <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Match Rating</span>
                          <span className="text-lg font-mono font-extrabold text-indigo-600 dark:text-indigo-400">{matchScore}%</span>
                        </div>
                      )}
                    </div>

                    {/* Quantitative parameters */}
                    <div className="bg-slate-50/50 dark:bg-slate-950/20 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1 text-slate-600 dark:text-slate-450 font-normal">
                      <p><span className="font-mono text-slate-400">Yield Weight:</span> <span className="font-semibold text-slate-900 dark:text-slate-100">{item.quantityKg} KG</span> of food</p>
                      <p><span className="font-mono text-slate-400">Description:</span> {item.quantityDesc}</p>
                    </div>

                    {/* Metadata tags */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-850 pt-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-300" /> Deadline: {new Date(item.pickupDeadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-300" /> {item.address}
                      </span>
                    </div>
                  </div>

                  {/* Booking actions panel footer */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    
                    {/* Status check */}
                    <div className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500 rounded-md">
                      {item.status === 'available' ? '🟢 COLD STORAGE READY' : '🔒 BOOKED IN RETRIEVAL'}
                    </div>

                    {isAvailable ? (
                      <button
                        onClick={() => handleRequestDonation(item.id, item.title)}
                        className="flex items-center gap-1.5 px-4.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition"
                      >
                        <CheckSquare className="w-4 h-4" /> Book Food Package
                      </button>
                    ) : (
                      <button
                        disabled
                        className="px-4.5 py-2 bg-slate-200 dark:bg-slate-800 text-slate-400 font-bold text-xs rounded-xl"
                      >
                        Reserved by Hope Shelter
                      </button>
                    )}

                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>

    </div>
  );
}
