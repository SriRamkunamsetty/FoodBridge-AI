import fs from 'fs';
import path from 'path';
import { 
  User, Donor, NGO, Volunteer, FoodDonation, FoodSafetyScore, 
  PickupRequest, DeliveryTask, AppNotification, ImpactMetrics, 
  WasteTrendData, LeaderboardEntry, AuditLog, AgentEvent, SystemCoreConfig
} from '../types.js';

// Durable local state file path
const DB_FILE = path.join(process.cwd(), 'assets', 'foodbridge_db.json');

// Memory cache of DB
let users: User[] = [];
let donors: Donor[] = [];
let ngos: NGO[] = [];
let volunteers: Volunteer[] = [];
let foodDonations: FoodDonation[] = [];
let foodSafetyScores: FoodSafetyScore[] = [];
let pickupRequests: PickupRequest[] = [];
let deliveries: DeliveryTask[] = [];
let notifications: AppNotification[] = [];
let impact: ImpactMetrics = {
  mealsSaved: 14820,
  foodSavedKg: 8960,
  ngosServed: 42,
  familiesHelped: 1850,
  volunteersActive: 156,
  co2ReductionKg: 19712, // ~2.2kg carbon per kg food saved
  moneySavedUsd: 44800,
  citiesCovered: 8
};
let wasteTrends: WasteTrendData[] = [
  { day: 'Mon', surplusKg: 120, predictedWasteKg: 110, demandScore: 82 },
  { day: 'Tue', surplusKg: 150, predictedWasteKg: 140, demandScore: 88 },
  { day: 'Wed', surplusKg: 110, predictedWasteKg: 95, demandScore: 78 },
  { day: 'Thu', surplusKg: 180, predictedWasteKg: 165, demandScore: 92 },
  { day: 'Fri', surplusKg: 240, predictedWasteKg: 220, demandScore: 95 },
  { day: 'Sat', surplusKg: 290, predictedWasteKg: 270, demandScore: 99 },
  { day: 'Sun', surplusKg: 160, predictedWasteKg: 150, demandScore: 85 }
];
let leaderboard: LeaderboardEntry[] = [
  { rank: 1, volunteerName: 'Sarah Jenkins', points: 1420, deliveriesCount: 48, badges: ['Food Hero', 'Top Driver', 'Community Champion'] },
  { rank: 2, volunteerName: 'David Kojo', points: 1250, deliveriesCount: 42, badges: ['Life Saver', 'Speed Dispatch'] },
  { rank: 3, volunteerName: 'Elena Rostova', points: 980, deliveriesCount: 33, badges: ['Impact Maker', 'Eco Guardian'] },
  { rank: 4, volunteerName: 'Marcus Vance', points: 850, deliveriesCount: 29, badges: ['Reliable Ally'] },
  { rank: 5, volunteerName: 'Aisha Lin', points: 720, deliveriesCount: 24, badges: ['Eco Guardian'] }
];
let auditLogs: AuditLog[] = [];
let agentEvents: AgentEvent[] = [
  { id: 'ae1', agentName: 'SafetyAgent', details: 'Scanned lasagna pan upload. Detected high-trust bakery context. Confidence: 94%.', severity: 'info', timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: 'ae2', agentName: 'MatchingAgent', details: 'Dispatched emergency alert to Hope Shelter for surplus biryani (30 portions). Matching ratio: 0.98.', severity: 'success', timestamp: new Date(Date.now() - 3000000).toISOString() },
  { id: 'ae3', agentName: 'LogisticsAgent', details: 'Multi-stop pickup route computed for Volunteer Sarah. Optimized distance: 4.8 km.', severity: 'info', timestamp: new Date(Date.now() - 2400000).toISOString() },
  { id: 'ae4', agentName: 'PredictionsAgent', details: 'Weekly demand peaks generated. Friday and Saturday evening food demand expected spike.', severity: 'info', timestamp: new Date(Date.now() - 1800000).toISOString() }
];
let systemConfig: SystemCoreConfig = {
  emergencyModeActive: false,
  emergencyRegion: 'North Sector',
  abuseReportsCount: 0,
  isSimulatedDb: true
};

// Seed initial data
function seedInitialData() {
  users = [
    { id: 'usr_donor_1', email: 'donor@foodbridge.org', name: 'Green Palace Catering', role: 'donor', createdAt: new Date().toISOString(), status: 'active' },
    { id: 'usr_ngo_1', email: 'ngo@foodbridge.org', name: 'Hope Haven Shelter', role: 'ngo', createdAt: new Date().toISOString(), status: 'active' },
    { id: 'usr_vol_1', email: 'volunteer@foodbridge.org', name: 'Sarah Jenkins', role: 'volunteer', createdAt: new Date().toISOString(), status: 'active' },
    { id: 'usr_admin_1', email: 'admin@foodbridge.org', name: 'Platform Director', role: 'admin', createdAt: new Date().toISOString(), status: 'active' }
  ];

  donors = [
    { id: 'dnr_1', userId: 'usr_donor_1', businessType: 'hotel', address: '450 Downtown Avenue, Suite A', phone: '+1 (555) 321-7890', verified: true }
  ];

  ngos = [
    { id: 'ngo_1', userId: 'usr_ngo_1', organizationName: 'Hope Haven Shelter', capacityPeople: 150, address: '82 Community Blvd, East Ward', focusCategory: 'homeless_shelter', verified: true }
  ];

  volunteers = [
    { id: 'vol_1', userId: 'usr_vol_1', phone: '+1 (555) 987-6543', vehicleType: 'car', points: 1420, contributionTier: 'Gold Partner' }
  ];

  foodDonations = [
    {
      id: 'don_1',
      donorId: 'dnr_1',
      donorName: 'Green Palace Catering',
      title: 'Surplus Festive Biryani & Grilled Vegetables',
      category: 'Cooked Meal',
      quantityDesc: '3 Large catering trays (~45-50 portions)',
      quantityKg: 22,
      preparationTime: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
      shelfLifeHours: 8,
      pickupDeadline: new Date(Date.now() + 14400000).toISOString(), // in 4 hours
      status: 'available',
      images: [],
      address: '450 Downtown Avenue, Suite A',
      lat: 40.7128,
      lng: -74.0060,
      createdAt: new Date(Date.now() - 7200000).toISOString()
    },
    {
      id: 'don_2',
      donorId: 'dnr_2',
      donorName: 'Golden Grain Bakery',
      title: 'Assorted Sourdough Boules and Croissants',
      category: 'Bakery',
      quantityDesc: '18 Sourdough loaves, 25 fresh croissants',
      quantityKg: 14,
      preparationTime: new Date(Date.now() - 14400000).toISOString(), // 4 hours ago
      shelfLifeHours: 24,
      pickupDeadline: new Date(Date.now() + 57600000).toISOString(), // in 16 hours
      status: 'reserved',
      images: [],
      address: '112 Bakers Lane, Plaza II',
      lat: 40.7250,
      lng: -74.0150,
      createdAt: new Date(Date.now() - 14400000).toISOString()
    },
    {
      id: 'don_3',
      donorId: 'dnr_3',
      donorName: 'Metropolitan Food Court',
      title: 'Gourmet Boxed Sandwiches & Wraps',
      category: 'Cooked Meal',
      quantityDesc: '35 individually packed chicken & vegan boxes',
      quantityKg: 12,
      preparationTime: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      shelfLifeHours: 6,
      pickupDeadline: new Date(Date.now() + 10800000).toISOString(), // in 3 hours
      status: 'completed',
      images: [],
      address: '700 Broadway Street',
      lat: 40.7011,
      lng: -74.0011,
      createdAt: new Date(Date.now() - 10800000).toISOString()
    }
  ];

  foodSafetyScores = [
    {
      id: 'fs_1',
      donationId: 'don_1',
      score: 95,
      status: 'Safe',
      confidence: 97,
      detailedAnalysis: '### AI Sanitation and Safety Report\n\n- **Visual Inspection**: Excellent preparation. Neatly packed in food-grade industrial trays.\n- **Preparation Window**: Standard hot-holding timeline under 3 hours.\n- **Risk Mitigations**: Highly controlled kitchen standard at Green Palace Catering. Food is marked clearly with major allergens: contains dairy (ghee), gluten.\n- **Temp Recommendations**: Re-heat to 165°F (74°C) for 15 seconds before beneficiary serving.',
      analyzedAt: new Date(Date.now() - 7100000).toISOString()
    },
    {
      id: 'fs_2',
      donationId: 'don_2',
      score: 98,
      status: 'Safe',
      confidence: 99,
      detailedAnalysis: '### AI Sanitation and Safety Report\n\n- **Visual Inspection**: Properly cooled baked goods. Shelved in clean, breathable eco-paper wraps.\n- **Risk Mitigations**: Low ambient pathogen risk. High shelf stability.\n- **Temp Recommendations**: Store in dry room temperature.',
      analyzedAt: new Date(Date.now() - 14300000).toISOString()
    }
  ];

  deliveries = [
    {
      id: 'del_1',
      donationId: 'don_2',
      donationTitle: 'Assorted Sourdough Boules and Croissants',
      donorName: 'Golden Grain Bakery',
      donorAddress: '112 Bakers Lane, Plaza II',
      ngoName: 'Hope Haven Shelter',
      ngoAddress: '82 Community Blvd, East Ward',
      volunteerId: 'vol_1',
      volunteerName: 'Sarah Jenkins',
      assignedAt: new Date(Date.now() - 3600000).toISOString(),
      status: 'in_transit',
      routeCoordinates: [
        { lat: 40.7250, lng: -74.0150 }, // Bakery
        { lat: 40.7180, lng: -74.0110 }, // Midpoint
        { lat: 40.7128, lng: -74.0060 }  // Shelter
      ]
    }
  ];

  pickupRequests = [
    {
      id: 'pr_1',
      donationId: 'don_1',
      ngoId: 'ngo_1',
      ngoName: 'Hope Haven Shelter',
      requestedAt: new Date(Date.now() - 5000000).toISOString(),
      status: 'pending',
      matchingScore: 92
    }
  ];

  notifications = [
    {
      id: 'not_1',
      userId: 'usr_donor_1',
      title: 'Perfect Match Computed',
      message: 'SafetyAgent validated your Festive Biryani. MatchingAgent matched to Hope Haven Shelter (92% compatibility match).',
      type: 'match',
      read: false,
      createdAt: new Date(Date.now() - 7000000).toISOString()
    },
    {
      id: 'not_2',
      userId: 'usr_vol_1',
      title: 'New Dispatch Alert',
      message: 'Active pickup route waiting from Golden Grain Bakery to Hope Haven. (Distance: 2.1 miles)',
      type: 'task',
      read: false,
      createdAt: new Date(Date.now() - 3600000).toISOString()
    }
  ];

  auditLogs = [
    { id: 'al_1', actorId: 'usr_donor_1', actorName: 'Green Palace Catering', action: 'CREATE_DONATION', entityName: 'food_donations', entityId: 'don_1', timestamp: new Date(Date.now() - 7200000).toISOString(), ipAddress: '158.42.12.92' },
    { id: 'al_2', actorId: 'usr_admin_1', actorName: 'Platform Director', action: 'VERIFY_USER', entityName: 'users', entityId: 'usr_ngo_1', timestamp: new Date(Date.now() - 10000000).toISOString(), ipAddress: '102.15.82.122' }
  ];
}

// Low-level helper to write state to disk
export function saveDB() {
  const data = {
    users,
    donors,
    ngos,
    volunteers,
    foodDonations,
    foodSafetyScores,
    pickupRequests,
    deliveries,
    notifications,
    impact,
    wasteTrends,
    leaderboard,
    auditLogs,
    agentEvents,
    systemConfig
  };
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to persist FoodBridge DB file:', error);
  }
}

// Low-level helper to load state from disk
export function loadDB() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
      users = data.users || [];
      donors = data.donors || [];
      ngos = data.ngos || [];
      volunteers = data.volunteers || [];
      foodDonations = data.foodDonations || [];
      foodSafetyScores = data.foodSafetyScores || [];
      pickupRequests = data.pickupRequests || [];
      deliveries = data.deliveries || [];
      notifications = data.notifications || [];
      impact = data.impact || impact;
      wasteTrends = data.wasteTrends || wasteTrends;
      leaderboard = data.leaderboard || leaderboard;
      auditLogs = data.auditLogs || auditLogs;
      agentEvents = data.agentEvents || agentEvents;
      systemConfig = data.systemConfig || systemConfig;
    } catch (error) {
      console.error('Stale DB file detected. Re-seeding database.', error);
      seedInitialData();
      saveDB();
    }
  } else {
    seedInitialData();
    saveDB();
  }
}

// Initialize on require
loadDB();

export const db = {
  getUsers: () => users,
  getUserById: (id: string) => users.find(u => u.id === id),
  getUserByEmail: (email: string) => users.find(u => u.email === email),
  createUser: (user: User) => {
    users.push(user);
    saveDB();
    return user;
  },

  getDonors: () => donors,
  createDonor: (donor: Donor) => {
    donors.push(donor);
    saveDB();
    return donor;
  },

  getNgos: () => ngos,
  createNGO: (ngo: NGO) => {
    ngos.push(ngo);
    saveDB();
    return ngo;
  },

  getVolunteers: () => volunteers,
  createVolunteer: (vol: Volunteer) => {
    volunteers.push(vol);
    saveDB();
    return vol;
  },

  getDonations: () => foodDonations,
  getDonationById: (id: string) => foodDonations.find(d => d.id === id),
  createDonation: (donation: FoodDonation) => {
    foodDonations.unshift(donation);
    saveDB();
    return donation;
  },
  updateDonationStatus: (id: string, status: FoodDonation['status']) => {
    const item = foodDonations.find(d => d.id === id);
    if (item) {
      item.status = status;
      saveDB();
    }
    return item;
  },

  getSafetyScores: () => foodSafetyScores,
  getSafetyScoreForDonation: (donationId: string) => foodSafetyScores.find(s => s.donationId === donationId),
  createSafetyScore: (score: FoodSafetyScore) => {
    foodSafetyScores.push(score);
    saveDB();
    return score;
  },

  getPickupRequests: () => pickupRequests,
  createPickupRequest: (req: PickupRequest) => {
    pickupRequests.push(req);
    saveDB();
    return req;
  },
  updatePickupStatus: (id: string, status: PickupRequest['status']) => {
    const item = pickupRequests.find(r => r.id === id);
    if (item) {
      item.status = status;
      saveDB();
    }
    return item;
  },

  getDeliveries: () => deliveries,
  createDelivery: (del: DeliveryTask) => {
    deliveries.unshift(del);
    saveDB();
    return del;
  },
  updateDeliveryStatus: (id: string, status: DeliveryTask['status'], deliveryNotes?: string) => {
    const item = deliveries.find(d => d.id === id);
    if (item) {
      item.status = status;
      if (deliveryNotes) {
        item.deliveryNotes = deliveryNotes;
      }
      if (status === 'delivered') {
        item.deliveredAt = new Date().toISOString();
      } else if (status === 'in_transit') {
        item.collectedAt = new Date().toISOString();
      }
      saveDB();
    }
    return item;
  },

  getNotifications: (userId: string) => notifications.filter(n => n.userId === userId || n.userId === 'all'),
  createNotification: (not: AppNotification) => {
    notifications.unshift(not);
    saveDB();
    return not;
  },
  markNotificationRead: (id: string) => {
    const n = notifications.find(not => not.id === id);
    if (n) {
      n.read = true;
      saveDB();
    }
  },

  getImpactMetrics: () => impact,
  addImpactMetrics: (m: Partial<ImpactMetrics>) => {
    impact = {
      mealsSaved: impact.mealsSaved + (m.mealsSaved || 0),
      foodSavedKg: impact.foodSavedKg + (m.foodSavedKg || 0),
      ngosServed: impact.ngosServed + (m.ngosServed || 0),
      familiesHelped: impact.familiesHelped + (m.familiesHelped || 0),
      volunteersActive: impact.volunteersActive + (m.volunteersActive || 0),
      co2ReductionKg: impact.co2ReductionKg + (m.co2ReductionKg || 0),
      moneySavedUsd: impact.moneySavedUsd + (m.moneySavedUsd || 0),
      citiesCovered: impact.citiesCovered + (m.citiesCovered || 0)
    };
    saveDB();
    return impact;
  },

  getWasteTrends: () => wasteTrends,
  getLeaderboard: () => leaderboard,
  updateLeaderboardPoints: (volName: string, pointsAdded: number) => {
    const idx = leaderboard.findIndex(l => l.volunteerName === volName);
    if (idx !== -1) {
      leaderboard[idx].points += pointsAdded;
      leaderboard[idx].deliveriesCount += 1;
      // Re-sort rank
      leaderboard.sort((a,b) => b.points - a.points);
      leaderboard.forEach((entry, index) => {
        entry.rank = index + 1;
      });
      saveDB();
    }
  },

  getAuditLogs: () => auditLogs,
  createAuditLog: (log: Omit<AuditLog, 'id' | 'timestamp'>) => {
    const newLog: AuditLog = {
      ...log,
      id: 'al_' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    auditLogs.unshift(newLog);
    saveDB();
    return newLog;
  },

  getAgentEvents: () => agentEvents,
  createAgentEvent: (evt: Omit<AgentEvent, 'id' | 'timestamp'>) => {
    const newEvt: AgentEvent = {
      ...evt,
      id: 'ae_' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    agentEvents.unshift(newEvt);
    // Limit to 40 events
    if (agentEvents.length > 40) {
      agentEvents.pop();
    }
    saveDB();
    return newEvt;
  },

  getSystemConfig: () => systemConfig,
  updateSystemConfig: (cfg: Partial<SystemCoreConfig>) => {
    systemConfig = { ...systemConfig, ...cfg };
    saveDB();
    return systemConfig;
  }
};
