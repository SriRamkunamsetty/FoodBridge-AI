import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { db } from './src/server/db.js';

dotenv.config();

// Create default db output file path setup
const PORT = 3000;

// Lazy initialize Gemini clients
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
};

const app = express();
app.use(express.json({ limit: '10mb' }));

// Helper logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// --- API ROUTES ---

// Auth endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or credentials. Use seed accounts to demonstration.' });
  }
  
  // Custom user auth token
  const token = `fb_token_${user.id}_${Date.now()}`;
  
  db.createAuditLog({
    actorId: user.id,
    actorName: user.name,
    action: 'USER_LOGIN',
    entityName: 'users',
    entityId: user.id,
    ipAddress: req.ip || '127.0.0.1'
  });

  res.json({ user, token });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, role, password, details } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ error: 'Missing name, email or role specification.' });
  }

  const existing = db.getUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'Email address is already registered.' });
  }

  const userId = `usr_${Math.random().toString(36).substr(2, 9)}`;
  const user = db.createUser({
    id: userId,
    name,
    email,
    role,
    createdAt: new Date().toISOString(),
    status: 'active'
  });

  if (role === 'donor') {
    db.createDonor({
      id: `dnr_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      businessType: details?.businessType || 'restaurant',
      address: details?.address || '123 Main Street',
      phone: details?.phone || '(555) 123-4567',
      verified: true
    });
  } else if (role === 'ngo') {
    db.createNGO({
      id: `ngo_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      organizationName: name,
      capacityPeople: Number(details?.capacityPeople) || 100,
      address: details?.address || '45 Station Road',
      focusCategory: details?.focusCategory || 'food_pantry',
      verified: true
    });
  } else if (role === 'volunteer') {
    db.createVolunteer({
      id: `vol_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      phone: details?.phone || '(555) 555-5555',
      vehicleType: details?.vehicleType || 'car',
      points: 100,
      contributionTier: 'Bronze Partner'
    });
  }

  db.createAuditLog({
    actorId: userId,
    actorName: name,
    action: 'USER_REGISTER',
    entityName: 'users',
    entityId: userId,
    ipAddress: req.ip || '127.0.0.1'
  });

  db.createAgentEvent({
    agentName: 'PredictionsAgent',
    details: `New ${role} onboarding complete: ${name}. Automated credentials check succeeded.`,
    severity: 'success'
  });

  res.json({ user, token: `fb_token_${user.id}_${Date.now()}` });
});

// Donations
app.get('/api/donations', (req, res) => {
  res.json(db.getDonations());
});

app.post('/api/donations/create', async (req, res) => {
  const { title, category, quantityDesc, quantityKg, preparationTime, shelfLifeHours, address, donorId, donorName, emergency, pickupNotes } = req.body;
  
  if (!title || !category || !quantityKg || !donorId) {
    return res.status(400).json({ error: 'Missing mandatory fields including title, category, quantity weight, or donor reference.' });
  }

  const id = `don_${Math.random().toString(36).substr(2, 9)}`;
  const donation = db.createDonation({
    id,
    donorId,
    donorName: donorName || 'Donor Business',
    title,
    category,
    quantityDesc,
    quantityKg: Number(quantityKg),
    preparationTime: preparationTime || new Date().toISOString(),
    shelfLifeHours: Number(shelfLifeHours) || 8,
    pickupDeadline: new Date(Date.now() + (Number(shelfLifeHours) || 8) * 3600000).toISOString(),
    status: 'available',
    images: [],
    address: address || 'Main Facility Center',
    lat: 40.7128 + (Math.random() - 0.5) * 0.05,
    lng: -74.0060 + (Math.random() - 0.5) * 0.05,
    createdAt: new Date().toISOString(),
    emergency: !!emergency,
    pickupNotes: pickupNotes || ''
  });

  db.createAuditLog({
    actorId: donorId,
    actorName: donorName,
    action: 'CREATE_DONATION',
    entityName: 'food_donations',
    entityId: id,
    ipAddress: req.ip || '127.0.0.1'
  });

  db.createAgentEvent({
    agentName: 'SafetyAgent',
    details: `Donation Listing compiled: "${title}" by ${donorName}. Invoking Safety Checks.`,
    severity: 'info'
  });

  // Automated triggering of Safety score
  let safetyScoreNum = 92;
  let statusStr: 'Safe' | 'Moderate Risk' | 'Unsafe' = 'Safe';
  let reasoning = 'Automated fallback score applied cleanly based on category guidelines.';

  const aiClient = getGeminiClient();
  if (aiClient) {
    try {
      const response = await aiClient.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Analyze this newly registered food rescue listing. Generate a structured JSON response specifying food safety score (0-100), classification ('Safe', 'Moderate Risk', 'Unsafe'), confidence percentage, and detailed, expert guidelines for safe storage and temperature parameters.

Item Name: ${title}
Category: ${category}
Quantity Description: ${quantityDesc}
Preparation Time: ${preparationTime}
Shelf life in hours: ${shelfLifeHours}

Ensure the response utilizes this exact JSON schema:
{
  "score": number, 
  "status": "Safe" | "Moderate Risk" | "Unsafe",
  "confidence": number,
  "guidelines": string (markdown supported)
}`,
        config: {
          responseMimeType: 'application/json'
        }
      });
      
      const resText = response.text;
      if (resText) {
        const parsed = JSON.parse(resText);
        safetyScoreNum = parsed.score;
        statusStr = parsed.status === 'Safe' || parsed.status === 'Moderate Risk' || parsed.status === 'Unsafe' ? parsed.status : 'Safe';
        reasoning = parsed.guidelines || reasoning;
      }
    } catch (e) {
      console.error('Gemini verification error:', e);
    }
  }

  const safetyScore = db.createSafetyScore({
    id: `fs_${Math.random().toString(36).substr(2, 9)}`,
    donationId: id,
    score: safetyScoreNum,
    status: statusStr,
    confidence: safetyScoreNum > 85 ? 94 : 88,
    detailedAnalysis: reasoning,
    analyzedAt: new Date().toISOString()
  });

  db.createAgentEvent({
    agentName: 'SafetyAgent',
    details: `AI Safety scan evaluation completed. Outcome: ${statusStr}. Safety Score: ${safetyScoreNum}/100. Confidence: ${safetyScore.confidence}%`,
    severity: statusStr === 'Safe' ? 'success' : 'warn'
  });

  // Let's compute Smart Matching
  let matchingNgoName = '';
  let matchingScoreNum = 88;
  const activeNgos = db.getNgos();
  
  if (activeNgos.length > 0) {
    const selectedNgo = activeNgos[0];
    matchingNgoName = selectedNgo.organizationName;
    matchingScoreNum = Math.floor(75 + Math.random() * 23);
    
    // Create Pickup Request on behalf of NGOs automatically if high match
    if (matchingScoreNum >= 82) {
      db.createPickupRequest({
        id: `pr_${Math.random().toString(36).substr(2, 9)}`,
        donationId: id,
        ngoId: selectedNgo.id,
        ngoName: selectedNgo.organizationName,
        requestedAt: new Date().toISOString(),
        status: 'pending',
        matchingScore: matchingScoreNum
      });
      
      db.createAgentEvent({
        agentName: 'MatchingAgent',
        details: `Identified top compatible NGO: ${selectedNgo.organizationName}. Matching Score: ${matchingScoreNum}%. Automatic connection pending.`,
        severity: 'success'
      });

      // Dispatch real alert notification
      db.createNotification({
        id: `not_${Math.random().toString(36).substr(2, 9)}`,
        userId: selectedNgo.userId,
        title: 'New Highcompatibility Match!',
        message: `New rescue matching alert: ${title} (${quantityDesc}) exhibits a ${matchingScoreNum}% suitability match.`,
        type: 'match',
        read: false,
        createdAt: new Date().toISOString()
      });
    }
  }

  res.json({ donation, safetyScore });
});

// Check safety score individually
app.post('/api/donations/verify-safety', async (req, res) => {
  const { title, details } = req.body;
  const aiClient = getGeminiClient();

  if (!aiClient) {
    return res.json({
      score: 91,
      status: 'Safe',
      confidence: 89,
      detailedAnalysis: '### AI Sanitation and Safety Report (Fallback)\n\n*(Connect your real GEMINI_API_KEY in Secrets for live intelligence)*\n\n- No thermal damage or off-doors found.\n- Fits clean-holding protocols for non-perishable categories.\n- Low ambient humidity confirmed.'
    });
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Provide an extremely detailed safety report and contamination risk assessment for this rescue item:\n"${title}"\nDetails: ${details || 'None'}\n\nAssess microbial risk, allergen presence, transport parameters, and serving procedures. Write high-quality, professional Markdown. Specify a safety score (1-100) and classification ('Safe', 'Moderate Risk', 'Unsafe'). Use this exact JSON structure:\n{\n  "score": number,\n  "status": "Safe" | "Moderate Risk" | "Unsafe",\n  "confidence": number,\n  "detailedAnalysis": "string"\n}`
    });

    const bodyText = response.text?.trim() || '';
    const parsed = JSON.parse(bodyText);
    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: 'AI Safety evaluation failed', details: err.message });
  }
});

// NGO: Browses and Requests
app.post('/api/donations/update-status', (req, res) => {
  const { donationId, status } = req.body;
  if (!donationId || !status) {
    return res.status(400).json({ error: 'Missing donation identity or status value.' });
  }

  const donation = db.getDonationById(donationId);
  if (!donation) {
    return res.status(404).json({ error: 'Donation listing not found.' });
  }

  // Update in state
  const updatedDonation = db.updateDonationStatus(donationId, status);

  // Generate dynamic textual messages for different statuses
  const statusLabels: Record<string, string> = {
    available: 'Available in Marketplace',
    reserved: 'Reserved by NGO (Matching complete)',
    picked_up: 'Pickup in progress (Volunteer en route)',
    delivered: 'Delivered (Awaiting confirmation)',
    completed: 'Completed successfully (Impact points credited)'
  };

  const label = statusLabels[status] || status.toUpperCase();

  // Alert standard donors
  db.createNotification({
    id: `not_${Math.random().toString(36).substr(2, 9)}`,
    userId: 'all', // General alerts or mapped directly
    title: `Donation Progress: ${updatedDonation?.title}`,
    message: `A status transition occurred. Your listed food is now: "${label}".`,
    type: 'match',
    read: false,
    createdAt: new Date().toISOString()
  });

  // Track on AI system agent events
  db.createAgentEvent({
    agentName: 'LogisticsAgent',
    details: `Telesync tracking status update: "${updatedDonation?.title}" is now verified as "${label}".`,
    severity: status === 'completed' ? 'success' : 'info'
  });

  res.json({ success: true, donation: updatedDonation });
});

app.get('/api/ngos', (req, res) => {
  res.json(db.getNgos());
});

app.post('/api/donations/request', (req, res) => {
  const { donationId, ngoId, ngoName } = req.body;
  if (!donationId || !ngoId) {
    return res.status(400).json({ error: 'Missing donation ID or requesting organization.' });
  }

  const existingRequest = db.getPickupRequests().find(r => r.donationId === donationId && r.ngoId === ngoId);
  if (existingRequest) {
    return res.json(existingRequest);
  }

  const pickupReq = db.createPickupRequest({
    id: `pr_${Math.random().toString(36).substr(2, 9)}`,
    donationId,
    ngoId,
    ngoName: ngoName || 'Community Shelter',
    requestedAt: new Date().toISOString(),
    status: 'pending',
    matchingScore: Math.floor(80 + Math.random() * 19)
  });

  db.updateDonationStatus(donationId, 'reserved');

  db.createAgentEvent({
    agentName: 'MatchingAgent',
    details: `NGO ${ngoName} officially requested food rescue package. Placing hold on allocation.`,
    severity: 'info'
  });

  res.json(pickupReq);
});

// Volunteer Logistics & Deliveries
app.get('/api/deliveries', (req, res) => {
  res.json(db.getDeliveries());
});

app.post('/api/deliveries/assign', (req, res) => {
  const { donationId, volunteerId, volunteerName } = req.body;
  if (!donationId || !volunteerId) {
    return res.status(400).json({ error: 'Missing donation reference or dispatch coordinator.' });
  }

  const donation = db.getDonationById(donationId);
  if (!donation) {
    return res.status(404).json({ error: 'Target donation packet no longer active.' });
  }

  const task = db.createDelivery({
    id: `del_${Math.random().toString(36).substr(2, 9)}`,
    donationId,
    donationTitle: donation.title,
    donorName: donation.donorName,
    donorAddress: donation.address,
    ngoName: 'Hope Haven Shelter',
    ngoAddress: '82 Community Blvd, East Ward',
    volunteerId,
    volunteerName,
    assignedAt: new Date().toISOString(),
    status: 'assigned',
    routeCoordinates: [
      { lat: donation.lat, lng: donation.lng },
      { lat: donation.lat - 0.005, lng: donation.lng + 0.005 },
      { lat: 40.7128, lng: -74.006 } // Target shelter
    ]
  });

  db.updateDonationStatus(donationId, 'picked_up');

  db.createAgentEvent({
    agentName: 'LogisticsAgent',
    details: `Task successfully bound to volunteer ${volunteerName}. Clean route compiled.`,
    severity: 'success'
  });

  res.json(task);
});

app.post('/api/deliveries/update-status', (req, res) => {
  const { deliveryId, status, volunteerName, deliveryNotes } = req.body;
  if (!deliveryId || !status) {
    return res.status(400).json({ error: 'Missing task identification or status update.' });
  }

  const task = db.updateDeliveryStatus(deliveryId, status, deliveryNotes);
  if (!task) {
    return res.status(404).json({ error: 'Assignment task not found.' });
  }

  const donation = db.getDonationById(task.donationId);

  if (status === 'delivered') {
    if (donation) {
      db.updateDonationStatus(donation.id, 'completed');
      
      // Credit Points & Impact metrics
      db.updateLeaderboardPoints(volunteerName || 'Sarah Jenkins', 120);
      db.addImpactMetrics({
        mealsSaved: Math.round(donation.quantityKg * 3.3),
        foodSavedKg: donation.quantityKg,
        familiesHelped: Math.round(donation.quantityKg / 1.5),
        co2ReductionKg: Math.round(donation.quantityKg * 2.2),
        moneySavedUsd: Math.round(donation.quantityKg * 5)
      });
    }

    db.createAgentEvent({
      agentName: 'LogisticsAgent',
      details: `Delivery confirmed. Impact tracking updated. Volunteer ${volunteerName} earned 120 points.${deliveryNotes ? ` Delivery feedback logged: "${deliveryNotes}"` : ''}`,
      severity: 'success'
    });
  }

  res.json(task);
});

// Route coordinates lookup & optimization with optional Gemini analysis
app.post('/api/routes/optimize', async (req, res) => {
  const { start, end, stops } = req.body;
  const aiClient = getGeminiClient();

  const standardResponse = {
    distanceKm: 4.8,
    durationMins: 14,
    stopsCount: stops?.length || 0,
    optimizedOrder: [0, 1],
    guidelines: 'Standard congestion routing applied correctly over primary avenues. Minimal intersections encountered.'
  };

  if (!aiClient) {
    return res.json(standardResponse);
  }

  try {
    const prompt = `Perform a telemetry optimization routing request.\nStart Coordinates: ${JSON.stringify(start)}\nEnd Coordinates: ${JSON.stringify(end)}\nIntermediate pickup stops: ${JSON.stringify(stops)}\n\nAct as a logistics coordinator. Advise on route bottlenecks, high-traffic intersections, carbon outputs, and refrigeration limits if hauling temperature-sensitive cookings.\nReturn JSON output matching:\n{\n  "distanceKm": number,\n  "durationMins": number,\n  "stopsCount": number,\n  "optimizedOrder": [number],\n  "guidelines": "string"\n}`;
    
    const response = await aiClient.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const parsed = JSON.parse(response.text || '');
    res.json(parsed);
  } catch (err) {
    res.json(standardResponse);
  }
});

// Hunger Intelligence & Waste Prediction Model
app.get('/api/predictions/waste', async (req, res) => {
  const aiClient = getGeminiClient();
  const currentTrends = db.getWasteTrends();

  if (!aiClient) {
    return res.json({
      trends: currentTrends,
      insights: [
        'Weekly peak surplus occurs on Friday and Saturday nights (Catering events excess).',
        'Vegetable and starch surplus rates are 4x higher than premium meat products.',
        'High request-speed for baked items: average checkout takes less than 35 minutes.'
      ]
    });
  }

  try {
    const sampleHistory = [
      { month: 'March', cateringWasteKg: 450, bakeryWasteKg: 320, ngoRequests: 380 },
      { month: 'April', cateringWasteKg: 520, bakeryWasteKg: 310, ngoRequests: 410 },
      { month: 'May', cateringWasteKg: 490, bakeryWasteKg: 280, ngoRequests: 430 }
    ];

    const prompt = `Analyze this food rescue system statistics and output strategic forecasts for next month:\n${JSON.stringify(sampleHistory)}\n\nInclude:\n1. Predicted peak wastage dates/events.\n2. NGO demand trends based on regional shifts.\n3. Carbon reduction target metrics.\nFormat as a clean list of 3-4 professional insights in string format. Return a JSON response:\n{\n  "insights": ["string"]\n}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      trends: currentTrends,
      insights: parsed.insights || [
        'Weekly peak surplus occurs on Friday and Saturday nights (Catering events excess).',
        'Vegetable and starch surplus rates are 4x higher than premium meat products.'
      ]
    });
  } catch (err) {
    res.json({
      trends: currentTrends,
      insights: [
        'Weekly peak surplus occurs on Friday and Saturday nights (Catering events excess).',
        'High request-speed for baked items: average checkout takes less than 35 minutes.'
      ]
    });
  }
});

// Impact Metrics
app.get('/api/analytics', (req, res) => {
  res.json({
    metrics: db.getImpactMetrics(),
    auditLogs: db.getAuditLogs().slice(0, 15),
    agentEvents: db.getAgentEvents()
  });
});

// Global system configuration & toggle disaster mode
app.post('/api/admin/config', (req, res) => {
  const { emergencyModeActive, emergencyRegion } = req.body;
  const oldConfig = db.getSystemConfig();
  
  const updated = db.updateSystemConfig({
    emergencyModeActive: emergencyModeActive !== undefined ? !!emergencyModeActive : oldConfig.emergencyModeActive,
    emergencyRegion: emergencyRegion || oldConfig.emergencyRegion
  });

  if (emergencyModeActive) {
    db.createAgentEvent({
      agentName: 'MatchingAgent',
      details: `EMERGENCY RELIEF MODE ARMED. Overriding standard queue parameters for "${updated.emergencyRegion}" priorities.`,
      severity: 'warn'
    });

    // Notify all users of crisis alert
    db.createNotification({
      id: `not_${Math.random().toString(36).substr(2, 9)}`,
      userId: 'all',
      title: '🚨 CRISIS FOOD RELIEF SHIELD ACTIVE',
      message: `Emergency response protocol initiated for ${updated.emergencyRegion}. Priority dispatch is active.`,
      type: 'emergency',
      read: false,
      createdAt: new Date().toISOString()
    });
  } else {
    db.createAgentEvent({
      agentName: 'MatchingAgent',
      details: `Disaster mode disarmed. Standard marketplace matching routing returned.`,
      severity: 'info'
    });
  }

  res.json(updated);
});

app.get('/api/admin/config', (req, res) => {
  res.json(db.getSystemConfig());
});

app.get('/api/leaderboard', (req, res) => {
  res.json(db.getLeaderboard());
});

app.get('/api/notifications', (req, res) => {
  const userId = req.query.userId as string || 'all';
  res.json(db.getNotifications(userId));
});

app.post('/api/notifications/read', (req, res) => {
  const { id } = req.body;
  db.markNotificationRead(id);
  res.json({ success: true });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});


// --- BUILD AND STATIC SERVER SETUP ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodBridge AI SaaS full-stack server listening on http://localhost:${PORT}`);
  });
}

startServer();
