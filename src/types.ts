export type UserRole = 'donor' | 'ngo' | 'volunteer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  status: 'active' | 'pending';
}

export interface Donor {
  id: string;
  userId: string;
  businessType: 'restaurant' | 'hotel' | 'bakery' | 'hostel' | 'cafeteria' | 'function_hall';
  address: string;
  phone: string;
  verified: boolean;
}

export interface NGO {
  id: string;
  userId: string;
  organizationName: string;
  capacityPeople: number;
  address: string;
  focusCategory: string;
  verified: boolean;
}

export interface Volunteer {
  id: string;
  userId: string;
  phone: string;
  vehicleType: 'bicycle' | 'motorcycle' | 'electric_scooter' | 'car' | 'van';
  points: number;
  contributionTier: string;
}

export type DonationStatus = 
  | 'draft' 
  | 'available' 
  | 'reserved' 
  | 'picked_up' 
  | 'delivered' 
  | 'completed' 
  | 'expired' 
  | 'cancelled';

export interface FoodDonation {
  id: string;
  donorId: string;
  donorName: string;
  title: string;
  category: 'Cooked Meal' | 'Bakery' | 'Produce' | 'Packaged Food' | 'Dairy' | 'Catering';
  quantityDesc: string; // e.g. "3 trays of lasagna, 10 bowls of rice"
  quantityKg: number;
  preparationTime: string;
  shelfLifeHours: number;
  pickupDeadline: string;
  status: DonationStatus;
  images: string[]; // base64 or mockup URLs
  address: string;
  lat: number;
  lng: number;
  createdAt: string;
  imageUrl?: string;
  emergency?: boolean;
  pickupNotes?: string;
}

export interface FoodSafetyScore {
  id: string;
  donationId: string;
  score: number; // 0 to 100
  status: 'Safe' | 'Moderate Risk' | 'Unsafe';
  confidence: number; // e.g. 96
  detailedAnalysis: string; // detailed MD of hazard controls, temperature limits
  analyzedAt: string;
}

export interface PickupRequest {
  id: string;
  donationId: string;
  ngoId: string;
  ngoName: string;
  requestedAt: string;
  status: 'pending' | 'accepted' | 'declined';
  matchingScore?: number;
}

export interface DeliveryTask {
  id: string;
  donationId: string;
  donationTitle: string;
  donorName: string;
  donorAddress: string;
  ngoName: string;
  ngoAddress: string;
  volunteerId?: string;
  volunteerName?: string;
  assignedAt?: string;
  collectedAt?: string;
  deliveredAt?: string;
  status: 'assigned' | 'in_transit' | 'delivered';
  routeCoordinates?: { lat: number; lng: number }[];
  deliveryNotes?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'new_donation' | 'match' | 'task' | 'emergency' | 'general';
  read: boolean;
  createdAt: string;
}

export interface ImpactMetrics {
  mealsSaved: number;
  foodSavedKg: number;
  ngosServed: number;
  familiesHelped: number;
  volunteersActive: number;
  co2ReductionKg: number;
  moneySavedUsd: number;
  citiesCovered: number;
}

export interface WasteTrendData {
  day: string;
  surplusKg: number;
  predictedWasteKg: number;
  demandScore: number;
}

export interface LeaderboardEntry {
  rank: number;
  volunteerName: string;
  points: number;
  deliveriesCount: number;
  badges: string[];
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityName: string;
  entityId: string;
  timestamp: string;
  ipAddress: string;
}

export interface AgentEvent {
  id: string;
  agentName: 'SafetyAgent' | 'MatchingAgent' | 'LogisticsAgent' | 'PredictionsAgent';
  details: string;
  severity: 'info' | 'warn' | 'success';
  timestamp: string;
}

export interface SystemCoreConfig {
  emergencyModeActive: boolean;
  emergencyRegion: string;
  abuseReportsCount: number;
  isSimulatedDb: boolean;
}
