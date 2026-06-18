import React, { useState } from 'react';
import { 
  Database, FileCode, Server, Shield, Layers, HelpCircle, 
  Terminal, Download, Cpu, Send, Clipboard, CheckCircle2 
} from 'lucide-react';

export default function AboutView() {
  const [activeTab, setActiveTab] = useState<'architecture' | 'schema' | 'er' | 'openapi' | 'devops'>('architecture');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const dbSchemaCode = `--- FOODBRIDGE AI PostgreSQL PRODUCTION SCHEMA ---

-- Role based auth, user registry
CREATE TABLE users (
    id VARCHAR(100) PRIMARY KEY,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('donor', 'ngo', 'volunteer', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended')),
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- Donor specific metrics and preferences
CREATE TABLE donors (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    business_type VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(30),
    verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_donor_unit UNIQUE(user_id)
);

-- NGO logistics and requirements
CREATE TABLE ngos (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_name VARCHAR(150) NOT NULL,
    capacity_people INTEGER NOT NULL DEFAULT 50,
    address TEXT NOT NULL,
    focus_category VARCHAR(50),
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Volunteer registrations and credentials
CREATE TABLE volunteers (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(30),
    vehicle_type VARCHAR(50) NOT NULL DEFAULT 'car',
    points INT DEFAULT 0,
    contribution_tier VARCHAR(50) DEFAULT 'Bronze Partner',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Central listing ledger
CREATE TABLE food_donations (
    id VARCHAR(100) PRIMARY KEY,
    donor_id VARCHAR(100) REFERENCES donors(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    quantity_desc TEXT NOT NULL,
    quantity_kg DECIMAL(10,2) NOT NULL,
    preparation_time TIMESTAMP WITH TIME ZONE NOT NULL,
    shelf_life_hours INTEGER NOT NULL,
    pickup_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'available',
    address TEXT NOT NULL,
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    emergency BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Multi photo references
CREATE TABLE food_images (
    id VARCHAR(100) PRIMARY KEY,
    donation_id VARCHAR(100) REFERENCES food_donations(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Real-time AI Hazard rating
CREATE TABLE food_safety_scores (
    id VARCHAR(100) PRIMARY KEY,
    donation_id VARCHAR(100) UNIQUE REFERENCES food_donations(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL,
    confidence_percentage DECIMAL(5,2) NOT NULL,
    detailed_analysis TEXT,
    analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Booking ledger
CREATE TABLE pickup_requests (
    id VARCHAR(100) PRIMARY KEY,
    donation_id VARCHAR(100) REFERENCES food_donations(id) ON DELETE CASCADE,
    ngo_id VARCHAR(100) REFERENCES ngos(id) ON DELETE CASCADE,
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'pending'
);

-- Logistics fulfillment ledger
CREATE TABLE deliveries (
    id VARCHAR(100) PRIMARY KEY,
    donation_id VARCHAR(100) REFERENCES food_donations(id) ON DELETE CASCADE,
    volunteer_id VARCHAR(100) REFERENCES volunteers(id) ON DELETE SET NULL,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    collected_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    delivered_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    status VARCHAR(30) DEFAULT 'assigned'
);

-- Indexes for performance scale (100,000+ users)
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_donations_status ON food_donations(status);
CREATE INDEX idx_donations_geo ON food_donations(latitude, longitude);
CREATE INDEX idx_pickup_ngo ON pickup_requests(ngo_id);
CREATE INDEX idx_deliveries_vol ON deliveries(volunteer_id);
`;

  const dockerComposeCode = `version: "3.8"
services:
  # Full-stack Node API with integrated static client serving
  frontend-backend:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - GEMINI_API_KEY=\${GEMINI_API_KEY}
      - APP_URL=http://localhost:3000
    restart: always

  # Persistent Postgres database instance
  postgres:
    image: postgres:15-alpine
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_DB=foodbridge
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=secure_postgres_pass
    volumes:
      - pgdata:/var/lib/postgresql/data
    restart: always

volumes:
  pgdata:
`;

  const dockerfileCode = `FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./
RUN npm install -g tsx
EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]
`;

  const githubActionsCode = `name: FoodBridge SaaS Continuous Delivery

on:
  push:
    branches: [ main ]

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3

    - name: Use Node.js 20
      uses: actions/setup-node@v3
      with:
        node-version: 20
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Run Schema Linter
      run: npm run lint

    - name: Compile and Bundle Server
      run: npm run build

    - name: Build Docker Container
      run: |
        docker build -t gcr.io/foodbridge-ai/sass-platform:\${{ github.sha }} .
`;

  const openApiDoc = `openapi: 3.0.3
info:
  title: FoodBridge AI API Spec
  description: High-throughput API gateway powering food security matching and analytics routing.
  version: 1.0.0
paths:
  /api/auth/login:
    post:
      summary: Session initialization
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email: { type: string }
                password: { type: string }
  /api/donations/create:
    post:
      summary: Register surplus meal package and trigger SafetyAgent
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                title: { type: string }
                category: { type: string }
                quantityKg: { type: number }
                preparationTime: { type: string }
                shelfLifeHours: { type: number }
  /api/donations/verify-safety:
    post:
      summary: Invoke Gemini model on real environmental data
  /api/predictions/waste:
    get:
      summary: Generate deep-waste insights and monthly regression trends
`;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Editorial Header */}
      <div className="text-center mb-12">
        <span className="font-mono text-xs uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400 px-3 py-1 rounded-full">
          Platform Blueprint & Specs
        </span>
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white mt-3">
          Architecture, Engineering & OpenAPI
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mt-4 text-sm sm:text-base leading-relaxed">
          Explore FoodBridge AI's complete, production-ready system architecture, audited PostgreSQL schema rules, optimal container specs, and multi-agent AI flow diagrams designed for 100k+ users.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap justify-center gap-2 mb-8 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'architecture', label: 'System Topology', icon: Layers },
          { id: 'schema', label: 'PostgreSQL Schema', icon: Database },
          { id: 'er', label: 'ER Relations Diagram', icon: Cpu },
          { id: 'openapi', label: 'API Specifications', icon: FileCode },
          { id: 'devops', label: 'DevOps & CI/CD', icon: Server }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        
        {/* Core Architecture */}
        {activeTab === 'architecture' && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-white mb-2">Multi-Agent AI Integration Loop</h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                FoodBridge AI handles dynamic matching, routing, and safety audits through a distributed Multi-Agent loop built on server-side Gemini API.
              </p>
            </div>

            {/* Visual Process Flow */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 py-6">
              {[
                { title: '1. Ingestion & Safety', agent: 'SafetyAgent', desc: 'Runs real-time optical/thermal safety diagnostics. Yields sanitization risk scores instantly.', color: 'border-emerald-200 bg-emerald-50/50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900' },
                { title: '2. Smart Match', agent: 'MatchingAgent', desc: 'Triage compatible shelters by volumetric demand, logistics availability, and shelf life metrics.', color: 'border-indigo-200 bg-indigo-50/50 text-indigo-800 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900' },
                { title: '3. Route Dispatch', agent: 'LogisticsAgent', desc: 'Solves Travelling Salesman routing across dynamic map vertices to optimize transport speeds.', color: 'border-cyan-200 bg-cyan-50/50 text-cyan-800 dark:bg-cyan-950/20 dark:text-cyan-400 dark:border-cyan-900' },
                { title: '4. Forecast Trends', agent: 'PredictionsAgent', desc: 'Applies regression forecasting model over weekly trash outputs to suggest waste mitigations.', color: 'border-purple-200 bg-purple-50/50 text-purple-800 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900' }
              ].map((step, idx) => (
                <div key={idx} className={`border p-5 rounded-xl flex flex-col justify-between ${step.color}`}>
                  <div>
                    <h3 className="font-semibold text-sm tracking-wide mb-1 text-slate-900 dark:text-slate-100">{step.title}</h3>
                    <span className="font-mono text-xs opacity-75 font-medium">{step.agent}</span>
                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{step.desc}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-end font-mono text-xs opacity-50">
                    0{idx+1}
                  </div>
                </div>
              ))}
            </div>

            {/* Key Advantages box */}
            <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-4 items-start">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 rounded-lg">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white text-sm">Enterprise Security Out-of-the-Box</h4>
                <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1 leading-relaxed">
                  Our system maintains a secure architecture where all sensitive credentials and server-side calls are kept under standard server-side constraints. The client interface communicates exclusively over gated REST API gateways, ensuring zero exposure of keys.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PostgreSQL Schema Tab */}
        {activeTab === 'schema' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Relational DDL Blueprint</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs">Production indexes, cascade rules, and role criteria constraints.</p>
              </div>
              <button 
                onClick={() => handleCopy(dbSchemaCode, 'schema')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copiedId === 'schema' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Clipboard className="w-3.5 h-3.5" />}
                {copiedId === 'schema' ? 'Copied!' : 'Copy SQL'}
              </button>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 overflow-x-auto max-h-[450px]">
              <pre className="font-mono text-xs text-slate-300 leading-relaxed whitespace-pre font-normal p-1 select-all">
                {dbSchemaCode}
              </pre>
            </div>
          </div>
        )}

        {/* ER Relations Diagram */}
        {activeTab === 'er' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Entity Relationship Vector Layout</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs">Primary Key constraints, Foreign References, and multiplicity tracking.</p>
            </div>

            {/* Beautiful visual HTML ER Diagram Node Chart */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 overflow-x-auto bg-slate-50 dark:bg-slate-950/40">
              <div className="min-w-[800px] grid grid-cols-3 gap-6 p-2">
                
                {/* User Card */}
                <div className="bg-white dark:bg-slate-900 rounded-lg border-2 border-slate-200 dark:border-slate-800 shadow-sm p-4">
                  <div className="font-display font-bold text-xs uppercase tracking-wider text-indigo-600 dark:text-indigo-400 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-2 flex items-center justify-between">
                    <span>users</span>
                    <span className="font-mono text-[10px] text-slate-400">1 : 1</span>
                  </div>
                  <ul className="font-mono text-xs space-y-1 text-slate-600 dark:text-slate-400">
                    <li className="font-semibold text-emerald-600">🗝️ id (PK)</li>
                    <li>📧 email (Unique)</li>
                    <li>🔒 password_hash</li>
                    <li>👤 name</li>
                    <li>🏷️ role (donor | ngo | volunteer)</li>
                    <li className="text-slate-400">🕒 created_at</li>
                  </ul>
                </div>

                {/* Arrow Column 1 */}
                <div className="flex flex-col justify-around py-4 items-center font-mono text-[11px] text-slate-400 text-center">
                  <div className="p-2 border border-slate-200 dark:border-800 rounded-lg bg-white dark:bg-slate-900 w-full">
                    <span>users.id ➔ donors.user_id</span>
                    <div className="h-0.5 bg-indigo-200 dark:bg-indigo-900 my-1"></div>
                    <span className="text-[9px]">Cascades Delete</span>
                  </div>
                  <div className="p-2 border border-slate-200 dark:border-800 rounded-lg bg-white dark:bg-slate-900 w-full mt-2">
                    <span>users.id ➔ ngos.user_id</span>
                    <div className="h-0.5 bg-indigo-200 dark:bg-indigo-900 my-1"></div>
                    <span className="text-[9px]">Cascades Delete</span>
                  </div>
                </div>

                {/* Child Tables (Donors, NGOs, Vol) */}
                <div className="space-y-4">
                  {/* Donors Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm p-4">
                    <div className="font-display font-bold text-xs uppercase tracking-wider text-pink-600 border-b border-light pb-1 mb-2">
                      donors
                    </div>
                    <ul className="font-mono text-xs space-y-1 text-slate-600 dark:text-slate-400">
                      <li className="font-semibold text-emerald-600">🗝️ id (PK)</li>
                      <li className="text-blue-500">🔗 user_id (FK)</li>
                      <li>🏢 business_type</li>
                      <li>📍 address</li>
                      <li>📞 phone</li>
                    </ul>
                  </div>

                  {/* NGOs Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm p-4">
                    <div className="font-display font-bold text-xs uppercase tracking-wider text-amber-600 border-b border-light pb-1 mb-2">
                      ngos
                    </div>
                    <ul className="font-mono text-xs space-y-1 text-slate-600 dark:text-slate-400">
                      <li className="font-semibold text-emerald-600">🗝️ id (PK)</li>
                      <li className="text-blue-500">🔗 user_id (FK)</li>
                      <li>👥 capacity_people</li>
                      <li>📍 address</li>
                    </ul>
                  </div>
                </div>

              </div>

              {/* Connecting Row 2 */}
              <div className="min-w-[800px] border-t border-dashed border-slate-200 dark:border-slate-800 my-6"></div>

              <div className="min-w-[800px] grid grid-cols-3 gap-6 p-2">
                
                {/* Food Donations Card */}
                <div className="bg-white dark:bg-slate-900 rounded-lg border-2 border-emerald-500 dark:border-emerald-600 shadow-md p-4">
                  <div className="font-display font-bold text-xs uppercase tracking-wider text-emerald-600 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-2 flex items-center justify-between">
                    <span>food_donations</span>
                    <span className="font-mono text-[10px] text-slate-400">Main Ledger</span>
                  </div>
                  <ul className="font-mono text-xs space-y-1 text-slate-600 dark:text-slate-400">
                    <li className="font-semibold text-emerald-600">🗝️ id (PK)</li>
                    <li className="text-blue-500">🔗 donor_id (FK)</li>
                    <li>🍎 title & category</li>
                    <li>📦 quantity_desc & kg</li>
                    <li>🕒 prep_time & shelf_life</li>
                    <li>🟢 status ('available', 'reserved')</li>
                    <li className="text-slate-400">🌐 latitude & longitude</li>
                  </ul>
                </div>

                {/* Central connecting logic */}
                <div className="flex flex-col justify-center items-center text-center font-mono text-[10px] text-slate-400">
                  <div className="p-2 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-900 w-full mb-2">
                    <span>1 Donation ➔ 1 SafetyScore</span>
                  </div>
                  <div className="p-2 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-900 w-full">
                    <span>1 Donation ➔ N Deliveries</span>
                  </div>
                </div>

                {/* Connected Children */}
                <div className="space-y-4">
                  {/* Food Safety Table */}
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm p-4">
                    <div className="font-display font-bold text-xs uppercase tracking-wider text-rose-500 border-b border-light pb-1 mb-2">
                      food_safety_scores
                    </div>
                    <ul className="font-mono text-xs space-y-1 text-slate-600 dark:text-slate-400">
                      <li className="font-semibold text-emerald-600">🗝️ id (PK)</li>
                      <li className="text-blue-500">🔗 donation_id (FK)</li>
                      <li>📉 score (0-100)</li>
                      <li>🛡️ status ('Safe' | 'Moderate Risk')</li>
                      <li>💬 detailed_analysis</li>
                    </ul>
                  </div>

                  {/* Deliveries Table */}
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm p-4">
                    <div className="font-display font-bold text-xs uppercase tracking-wider text-cyan-500 border-b border-light pb-1 mb-2">
                      deliveries
                    </div>
                    <ul className="font-mono text-xs space-y-1 text-slate-600 dark:text-slate-400">
                      <li className="font-semibold text-emerald-600">🗝️ id (PK)</li>
                      <li className="text-blue-500">🔗 donation_id (FK)</li>
                      <li className="text-blue-500">🔗 volunteer_id (FK)</li>
                      <li>🕒 assigned_at & delivered_at</li>
                      <li>🏃 status ('in_transit' | 'delivered')</li>
                    </ul>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* OpenAPI Spec */}
        {activeTab === 'openapi' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">OpenAPI REST Route Spec</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs">Standardized Swagger YAML configuration parameters.</p>
              </div>
              <button 
                onClick={() => handleCopy(openApiDoc, 'openapi')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copiedId === 'openapi' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Clipboard className="w-3.5 h-3.5" />}
                {copiedId === 'openapi' ? 'Copied!' : 'Copy YAML'}
              </button>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 overflow-x-auto max-h-[450px]">
              <pre className="font-mono text-xs text-slate-350 leading-relaxed whitespace-pre font-normal p-1 select-all">
                {openApiDoc}
              </pre>
            </div>
          </div>
        )}

        {/* DevOps Scripts */}
        {activeTab === 'devops' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Docker & CD pipeline specifications</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs">Seamless self-contained containerization scripts and continuous deployment triggers.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Docker Compose */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">docker-compose.yml</span>
                  <button onClick={() => handleCopy(dockerComposeCode, 'compose')} className="text-slate-500 hover:text-emerald-600 text-xs flex items-center gap-1">
                    {copiedId === 'compose' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 h-[260px] overflow-auto">
                  <pre className="font-mono text-[11px] text-slate-400 leading-normal p-0">{dockerComposeCode}</pre>
                </div>
              </div>

              {/* Dockerfile */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">Dockerfile</span>
                  <button onClick={() => handleCopy(dockerfileCode, 'df')} className="text-slate-500 hover:text-emerald-600 text-xs flex items-center gap-1">
                    {copiedId === 'df' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 h-[260px] overflow-auto">
                  <pre className="font-mono text-[11px] text-slate-400 leading-normal p-0">{dockerfileCode}</pre>
                </div>
              </div>

              {/* CI/CD Actions */}
              <div className="space-y-2 lg:col-span-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">.github/workflows/deploy.yml</span>
                  <button onClick={() => handleCopy(githubActionsCode, 'cicd')} className="text-slate-500 hover:text-emerald-600 text-xs flex items-center gap-1">
                    {copiedId === 'cicd' ? 'Copied!' : 'Copy Script'}
                  </button>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 h-[180px] overflow-auto">
                  <pre className="font-mono text-[11px] text-slate-400 leading-normal p-0">{githubActionsCode}</pre>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
