import React, { useState, useEffect } from 'react';
import { 
  Lock, Settings, ShieldAlert, Cpu, Award, TrendingUp, Hand, Users, Sparkles, 
  RotateCw, RefreshCw, AlertOctagon, Terminal, Flame, Info, CheckCircle2 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { AgentEvent, AuditLog, ImpactMetrics, SystemCoreConfig } from '../types.js';

interface AdminDashboardProps {
  onRefresh: () => void;
}

export default function AdminDashboard({ onRefresh }: AdminDashboardProps) {
  const [metrics, setMetrics] = useState<ImpactMetrics>({
    mealsSaved: 14820,
    foodSavedKg: 8960,
    ngosServed: 42,
    familiesHelped: 1850,
    volunteersActive: 156,
    co2ReductionKg: 19712,
    moneySavedUsd: 44800,
    citiesCovered: 8
  });
  
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [agentEvents, setAgentEvents] = useState<AgentEvent[]>([]);
  const [sysConfig, setSysConfig] = useState<SystemCoreConfig>({
    emergencyModeActive: false,
    emergencyRegion: 'North Sector',
    abuseReportsCount: 0,
    isSimulatedDb: true
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isChangingConfig, setIsChangingConfig] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // AI Insights generated on the fly
  const [insights, setInsights] = useState<string[]>([
    'Weekly peak surplus occurs on Friday and Saturday nights (Catering events excess).',
    'Vegetable and starch surplus rates are 4x higher than premium meat products.',
    'High request-speed for baked items: average checkout takes less than 35 minutes.'
  ]);

  const [forecastLoading, setForecastLoading] = useState(false);

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      setMetrics(data.metrics || metrics);
      setAuditLogs(data.auditLogs || []);
      setAgentEvents(data.agentEvents || []);

      const cfgRes = await fetch('/api/admin/config');
      const cfgData = await cfgRes.json();
      setSysConfig(cfgData);
      
      setIsLoading(false);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleEmergency = async () => {
    setIsChangingConfig(true);
    try {
      const resp = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emergencyModeActive: !sysConfig.emergencyModeActive,
          emergencyRegion: sysConfig.emergencyRegion
        })
      });

      if (resp.ok) {
        const updated = await resp.json();
        setSysConfig(updated);
        setToast(updated.emergencyModeActive ? 'CRISIS EMERGENCY SHIELD ARMED!' : 'Crisis protocol deactivated.');
        fetchAdminData();
        onRefresh();
        setTimeout(() => setToast(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsChangingConfig(false);
    }
  };

  const triggerPredictionsModel = async () => {
    setForecastLoading(true);
    setToast('AnalyticsAgent: Aligning multi-variant regression matrices...');
    setTimeout(() => setToast(null), 3000);

    try {
      const resp = await fetch('/api/predictions/waste');
      const data = await resp.json();
      if (data.insights) {
        setInsights(data.insights);
      }
      setToast('Predictions model compiled successfully!');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setForecastLoading(false);
    }
  };

  // Recharts local dataset for surplus vs waste trend visual
  const trendData = [
    { day: 'Mon', surplus: 120, predicted: 110 },
    { day: 'Tue', surplus: 155, predicted: 135 },
    { day: 'Wed', surplus: 110, predicted: 95 },
    { day: 'Thu', surplus: 185, predicted: 160 },
    { day: 'Fri', surplus: 240, predicted: 215 },
    { day: 'Sat', surplus: 295, predicted: 265 },
    { day: 'Sun', surplus: 165, predicted: 145 }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-5 py-3.5 rounded-xl shadow-2xl border border-slate-800 dark:border-slate-200 text-sm animate-bounce">
          <Flame className="w-4 h-4 text-rose-500 animate-pulse" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Banner Control Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-slate-905 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl gap-4">
        
        <div className="space-y-11">
          <div className="flex items-center gap-1.5">
            <span className="p-1.5 bg-rose-50 dark:bg-rose-950/20 text-rose-600 rounded-lg">
              <ShieldAlert className="w-4.5 h-4.5" />
            </span>
            <span className="text-xs uppercase font-mono tracking-wider font-semibold text-slate-500">Security Command Gate</span>
          </div>
          <h2 className="text-lg font-display font-extrabold text-slate-950 dark:text-white mt-1">Disaster Relief Priority Settings</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Override typical matching cues to shift available yields towards crisis regions instantly.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <select 
            value={sysConfig.emergencyRegion}
            onChange={(e) => setSysConfig({ ...sysConfig, emergencyRegion: e.target.value })}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 text-slate-950 dark:text-white font-semibold font-mono"
          >
            <option value="North Sector">North Sector</option>
            <option value="East Main">East Main</option>
            <option value="West Valley">West Valley</option>
            <option value="South Coast">South Coast</option>
          </select>
          
          <button
            onClick={handleToggleEmergency}
            disabled={isChangingConfig}
            className={`px-5 py-2 rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5 ${
              sysConfig.emergencyModeActive 
                ? 'bg-rose-600 text-white hover:bg-rose-700 animate-pulse' 
                : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            {sysConfig.emergencyModeActive ? 'Emergency Relief Mode ACTIVE' : 'Arm Emergency Mode'}
          </button>
        </div>

      </div>

      {/* Aggregate Bento Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {[
          { title: 'Meals Saved', count: metrics.mealsSaved, desc: 'Fulfillment completed', color: 'text-emerald-600' },
          { title: 'Surplus Solid (kg)', count: metrics.foodSavedKg, desc: 'Avoided garbage landfills', color: 'text-indigo-600' },
          { title: 'CO₂ Avoided', count: `${metrics.co2ReductionKg} kg`, desc: 'Carbon metric matched', color: 'text-rose-500' },
          { title: 'Financial Saved', count: `$${metrics.moneySavedUsd}`, desc: 'Average calculated cost', color: 'text-cyan-500' }
        ].map((item, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-1">
            <span className="text-[10px] sm:text-xs uppercase font-mono tracking-wider text-slate-400 block">{item.title}</span>
            <span className={`text-xl sm:text-3xl font-display font-black block tracking-tight ${item.color}`}>{item.count}</span>
            <span className="text-[9px] sm:text-xs text-slate-400 block leading-none">{item.desc}</span>
          </div>
        ))}
      </div>

      {/* Middle Grid: Waste Prediction Visual and Agent event loggers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Waste Prediction (Col 7) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center bg-transparent">
            <div>
              <h3 className="font-display font-extrabold text-slate-950 dark:text-white text-sm sm:text-base flex items-center gap-1.5">
                <TrendingUp className="w-4.5 h-4.5 text-emerald-500" /> Surplus vs. Waste Analytics
              </h3>
              <p className="text-[10px] text-slate-400">Time-series forecasting based on culinary category trends.</p>
            </div>
            
            <button 
              onClick={triggerPredictionsModel}
              disabled={forecastLoading}
              className="px-3 py-1 bg-emerald-50/50 hover:bg-emerald-100 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900 text-emerald-700 font-bold text-[10px] rounded-lg transition-all flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${forecastLoading ? 'animate-spin' : ''}`} /> Run Forecast
            </button>
          </div>

          {/* Recharts chart area */}
          <div className="h-[210px] w-full bg-slate-50/30 dark:bg-slate-950/20 rounded-xl p-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSurplus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="day" style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                <YAxis style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                <Tooltip />
                <Area type="monotone" dataKey="surplus" stroke="#10b981" fillOpacity={1} fill="url(#colorSurplus)" strokeWidth={2} name="Weekly Surplus (kg)" />
                <Area type="monotone" dataKey="predicted" stroke="#818cf8" fillOpacity={1} fill="url(#colorPredicted)" strokeWidth={2} name="Forecasted Waste" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* AI Insights display area */}
          <div className="space-y-2.5 p-4 bg-emerald-50/25 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/40 rounded-2xl/xl rounded-xl">
            <span className="text-[11px] font-mono text-emerald-750 dark:text-emerald-400 font-bold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> PredictionsAgent Insights Forecast
            </span>
            <ul className="text-xs space-y-1.5 text-slate-600 dark:text-slate-350 font-normal leading-relaxed">
              {insights.map((insight, idx) => (
                <li key={idx} className="flex gap-2 items-start">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Multi-Agent Console telemetry list (Col 5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-extrabold text-slate-905 dark:text-white text-xs sm:text-sm flex items-center gap-1.5">
                <Cpu className="w-4.5 h-4.5 text-slate-700 dark:text-slate-200" /> Multi-Agent Log Telemetry
              </h3>
              <p className="text-[10px] text-slate-400">Monitoring real-time API feedback states.</p>
            </div>
            <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 border border-emerald-100 text-[9px] font-mono rounded-md font-bold">
              SYS: ALIVE
            </span>
          </div>

          {/* Telemetry Stream box */}
          <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl h-[330px] overflow-y-auto space-y-3 font-mono">
            {agentEvents.map((evt, idx) => (
              <div key={evt.id || idx} className="text-[10px] border-b border-slate-900/60 pb-2 space-y-1">
                <div className="flex justify-between items-center text-slate-500">
                  <span className="font-bold text-indigo-400">{evt.agentName}</span>
                  <span>{new Date(evt.timestamp).toLocaleTimeString([], { hour12: false })}</span>
                </div>
                <p className="text-slate-300 leading-normal">{evt.details}</p>
                <div className="flex gap-2 text-[9px] uppercase tracking-wide opacity-50">
                  <span>API_CODE: 200</span>
                  <span>CONFIDENCE: 92%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Security Audit Log */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center text-xs">
          <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">Relational PostgreSQL Audit logs (Audit Tracking)</h3>
          <span className="text-slate-400">Total Audit rows: {auditLogs.length} verified operations</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-500 font-mono">
            <thead className="bg-slate-50 dark:bg-slate-950/45 text-slate-700 dark:text-slate-300 uppercase text-[10px]">
              <tr>
                <th className="p-3">Record ID</th>
                <th className="p-3">Actor / Authority</th>
                <th className="p-3">Action</th>
                <th className="p-3">Table Relation</th>
                <th className="p-3">Target ID</th>
                <th className="p-3">IP Address</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/10">
                  <td className="p-3 text-emerald-500 font-semibold">{log.id}</td>
                  <td className="p-3 text-slate-900 dark:text-white font-medium">{log.actorName}</td>
                  <td className="p-3"><span className="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 px-2 py-0.5 rounded-md text-[10px] font-bold">{log.action}</span></td>
                  <td className="p-3">{log.entityName}</td>
                  <td className="p-3 text-slate-400">{log.entityId}</td>
                  <td className="p-3">{log.ipAddress}</td>
                  <td className="p-3">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
