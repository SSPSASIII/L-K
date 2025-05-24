// src/app/dashboard/page.tsx
'use client';

import React, { useState, useEffect, type FC } from 'react';
import { getFunctions, httpsCallable, type Functions } from 'firebase/functions';
import { app } from '@/lib/firebase'; // Your Firebase app instance
import { useAuth } from '@/context/AuthContext'; // Import useAuth
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react'; // For loading states

// Type definitions for the new dashboard
interface HistoricalRevenueItem {
  name: string;
  revenue: number;
}

interface EnhancedInputState {
  historicalRevenue: HistoricalRevenueItem[];
  productionCapacity: number;
  marketingSpend: number;
  laborCostIndex: number;
  companyLifecycleStage: string;
  naturalDisasterLikelihood: string;
  currentLKRUSDRate: number;
}

interface SnapshotData {
  lkrUsd: number;
  gdpGrowth: number;
  inflation: number;
  cottonLkr: number;
  exportGrowth: number;
  unemployment: number;
  lastUpdated: string;
}

interface CorePredictionData {
  revenue: number;
  profit: number;
  margin: number;
  season: string;
  laborEfficiency: number;
  totalExpenses: number;
  revenuePerUnit: number;
}

interface EnhancedPredictionResult extends CorePredictionData {
  enhancedRevenue: number;
  enhancedProfit: number;
  enhancedMargin: number;
  confidence: number;
  adjustmentFactors: {
    lifecycle: number;
    disaster: number;
    currency: number;
  };
}

interface BusinessInsight {
  type: 'positive' | 'risk' | 'opportunity';
  category: string;
  message: string;
  impact: 'high' | 'medium' | 'low';
}

interface PredictionResponseData {
  success: boolean;
  prediction: EnhancedPredictionResult;
  insights: BusinessInsight[];
  confidence: number;
  timestamp: string;
  modelInfo: {
    version: string;
    coreAccuracy: string;
    enhancedFeatures: boolean;
  };
}

interface EnhancedAnalyticsData {
  averageRevenue: number;
  averageProfit: number;
  averageMargin: number;
  confidenceScore: number;
  trendDirection: 'stable' | 'growing' | 'declining';
  riskLevel: 'low' | 'medium' | 'high';
  totalPredictions?: number; // Added as it's in calculateAdvancedAnalytics
}

const EnhancedDashboard: FC = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const router = useRouter();

  const [snapshot, setSnapshot] = useState<SnapshotData | null>(null);
  const [analytics, setAnalytics] = useState<EnhancedAnalyticsData | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponseData | null>(null);
  const [loadingPrediction, setLoadingPrediction] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [enhancedInput, setEnhancedInput] = useState<EnhancedInputState>({
    historicalRevenue: [
      { name: "Q1 23", revenue: 160000000 },
      { name: "Q2 23", revenue: 170000000 },
      { name: "Q3 23", revenue: 165000000 },
      { name: "Q4 23", revenue: 180000000 }
    ],
    productionCapacity: 50000,
    marketingSpend: 5000000,
    laborCostIndex: 1.0,
    companyLifecycleStage: "Growth",
    naturalDisasterLikelihood: "Low",
    currentLKRUSDRate: 306.50
  });

  const functionsInstance: Functions = getFunctions(app);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      loadCurrentSnapshot();
      loadEnhancedAnalytics();
    }
  }, [user, authLoading, router]);

  const handleSignOut = async () => {
    try {
      await signOut();
      // AuthContext will handle redirect to /login
    } catch (e) {
      console.error("Logout failed", e);
      setError("Failed to log out.");
    }
  };

  const loadCurrentSnapshot = async () => {
    setError(null);
    try {
      const getCurrentSnapshotFn = httpsCallable<unknown, { success: boolean, snapshot: SnapshotData }>(functionsInstance, 'getCurrentSnapshot');
      const result = await getCurrentSnapshotFn();
      
      if (result.data.success) {
        setSnapshot(result.data.snapshot);
      } else {
        setError("Failed to load current snapshot.");
      }
    } catch (err: any) {
      console.error('Snapshot error:', err);
      setError('Snapshot error: ' + err.message);
    }
  };

  const loadEnhancedAnalytics = async () => {
    setError(null);
    try {
      const getEnhancedAnalyticsFn = httpsCallable<{ days: number }, { success: boolean, analytics: EnhancedAnalyticsData }>(functionsInstance, 'getEnhancedAnalytics');
      const result = await getEnhancedAnalyticsFn({ days: 30 });
      
      if (result.data.success) {
        setAnalytics(result.data.analytics);
      } else {
         setError("Failed to load analytics.");
      }
    } catch (err: any) {
      console.error('Analytics error:', err);
      setError('Analytics error: ' + err.message);
    }
  };

  const getEnhancedPrediction = async () => {
    setLoadingPrediction(true);
    setError(null);
    
    try {
      // Ensure numeric fields are indeed numbers, not strings from input
      const processedInput: EnhancedInputState = {
        ...enhancedInput,
        productionCapacity: Number(enhancedInput.productionCapacity) || 0,
        marketingSpend: Number(enhancedInput.marketingSpend) || 0,
        laborCostIndex: Number(enhancedInput.laborCostIndex) || 0,
        currentLKRUSDRate: Number(enhancedInput.currentLKRUSDRate) || 0,
        historicalRevenue: enhancedInput.historicalRevenue.map(item => ({
          ...item,
          revenue: Number(item.revenue) || 0
        }))
      };

      const enhancedPredictionFn = httpsCallable<EnhancedInputState, PredictionResponseData>(functionsInstance, 'enhancedPrediction');
      const result = await enhancedPredictionFn(processedInput);
      
      if (result.data.success) {
        setPrediction(result.data);
        loadEnhancedAnalytics(); // Refresh analytics
      } else {
        setError("Enhanced prediction failed. Please check inputs or server logs.");
      }
    } catch (err: any) {
      console.error('Enhanced prediction error:', err);
      setError('Enhanced prediction error: ' + err.message);
    }
    
    setLoadingPrediction(false);
  };

  const formatCurrency = (value: number | undefined) => {
    if (value === undefined) return 'N/A';
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEnhancedInput(prev => ({ ...prev, [name]: value }));
  };

  const handleHistoricalRevenueChange = (index: number, field: keyof HistoricalRevenueItem, value: string) => {
    const updatedHistoricalRevenue = [...enhancedInput.historicalRevenue];
    const itemToUpdate = { ...updatedHistoricalRevenue[index] };
    if (field === 'name') {
      itemToUpdate.name = value;
    } else if (field === 'revenue') {
      itemToUpdate.revenue = Number(value) || 0;
    }
    updatedHistoricalRevenue[index] = itemToUpdate;
    setEnhancedInput(prev => ({ ...prev, historicalRevenue: updatedHistoricalRevenue }));
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <Loader2 className="w-12 h-12 text-blue-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-400">
            🧠 LankaForecaster Pro
          </h1>
          <button 
            onClick={handleSignOut}
            className="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Current Snapshot */}
        <div className="bg-gray-800 rounded-xl p-6 shadow-xl">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            🌍 Current Snapshot
          </h2>
          <p className="text-gray-400 text-sm mb-4">
            Illustrative real-time economic factors.
          </p>
          
          {snapshot ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-gray-700 p-4 rounded-lg text-center"><div className="text-sm text-gray-400">LKR/USD</div><div className="text-xl font-bold">{snapshot.lkrUsd.toFixed(2)}</div></div>
              <div className="bg-gray-700 p-4 rounded-lg text-center"><div className="text-sm text-gray-400">GDP Growth</div><div className="text-xl font-bold">{snapshot.gdpGrowth.toFixed(1)}%</div></div>
              <div className="bg-gray-700 p-4 rounded-lg text-center"><div className="text-sm text-gray-400">Inflation</div><div className="text-xl font-bold">{snapshot.inflation.toFixed(1)}%</div></div>
              <div className="bg-gray-700 p-4 rounded-lg text-center"><div className="text-sm text-gray-400">Cotton LKR</div><div className="text-xl font-bold">{snapshot.cottonLkr}</div></div>
              <div className="bg-gray-700 p-4 rounded-lg text-center"><div className="text-sm text-gray-400">Export Growth</div><div className="text-xl font-bold">{snapshot.exportGrowth.toFixed(1)}%</div></div>
              <div className="bg-gray-700 p-4 rounded-lg text-center"><div className="text-sm text-gray-400">Unemployment</div><div className="text-xl font-bold">{snapshot.unemployment.toFixed(1)}%</div></div>
            </div>
          ) : (
             <p className="text-gray-500">Loading snapshot data...</p>
          )}
        </div>
        
        {error && (
          <div className="bg-red-900/30 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
            <strong className="font-bold">Error: </strong> 
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {/* Prediction Input & Results Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Input Panel */}
            <div className="lg:col-span-1 bg-gray-800 rounded-xl p-6 shadow-xl">
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                    🔧 Prediction Input
                </h2>
                <p className="text-gray-400 text-sm mb-4">
                    Provide company data for the advanced forecast.
                </p>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-gray-300 mb-1">Hist. Revenue (JSON)</label>
                        <textarea
                            name="historicalRevenue"
                            value={JSON.stringify(enhancedInput.historicalRevenue, null, 2)}
                            onChange={(e) => {
                                try {
                                    const parsed = JSON.parse(e.target.value);
                                    if (Array.isArray(parsed)) {
                                        setEnhancedInput(prev => ({ ...prev, historicalRevenue: parsed }));
                                    }
                                } catch (parseError) {
                                    console.warn("Invalid JSON for historical revenue");
                                }
                            }}
                            className="w-full h-24 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-xs font-mono"
                            placeholder='[{"name": "Q1 23", "revenue": 160000000}, ...]'
                        />
                    </div>
                     <div>
                        <label htmlFor="productionCapacity" className="block text-sm text-gray-300 mb-1">Prod. Capacity (Units/Q)</label>
                        <input id="productionCapacity" name="productionCapacity" type="number" value={enhancedInput.productionCapacity} onChange={handleInputChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white" />
                    </div>
                    <div>
                        <label htmlFor="marketingSpend" className="block text-sm text-gray-300 mb-1">Marketing Spend (LKR)</label>
                        <input id="marketingSpend" name="marketingSpend" type="number" value={enhancedInput.marketingSpend} onChange={handleInputChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white" />
                    </div>
                    <div>
                        <label htmlFor="laborCostIndex" className="block text-sm text-gray-300 mb-1">Labor Cost Index (1.0=avg)</label>
                        <input id="laborCostIndex" name="laborCostIndex" type="number" step="0.01" value={enhancedInput.laborCostIndex} onChange={handleInputChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white" />
                    </div>
                     <div>
                        <label htmlFor="companyLifecycleStage" className="block text-sm text-gray-300 mb-1">Company Lifecycle</label>
                        <select id="companyLifecycleStage" name="companyLifecycleStage" value={enhancedInput.companyLifecycleStage} onChange={handleInputChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white">
                            <option value="Startup">Startup</option>
                            <option value="Growth">Growth</option>
                            <option value="Mature">Mature</option>
                            <option value="Decline">Decline</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="naturalDisasterLikelihood" className="block text-sm text-gray-300 mb-1">Nat. Disaster Likelihood</label>
                        <select id="naturalDisasterLikelihood" name="naturalDisasterLikelihood" value={enhancedInput.naturalDisasterLikelihood} onChange={handleInputChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white">
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="currentLKRUSDRate" className="block text-sm text-gray-300 mb-1">Current LKR/USD Rate</label>
                        <input id="currentLKRUSDRate" name="currentLKRUSDRate" type="number" step="0.01" value={enhancedInput.currentLKRUSDRate} onChange={handleInputChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white" placeholder="e.g., 306.50" />
                    </div>
                    <div className="pt-2">
                        <button onClick={getEnhancedPrediction} disabled={loadingPrediction} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 px-6 rounded-lg transition duration-200 flex items-center justify-center">
                            {loadingPrediction ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : <span className="mr-2 text-lg">🎯</span>}
                            {loadingPrediction ? 'Forecasting...' : 'Predict Revenue (Enhanced)'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Results Panel */}
            <div className="lg:col-span-2 bg-gray-800 rounded-xl p-6 shadow-xl space-y-6">
                <div>
                    <h2 className="text-xl font-semibold mb-4 flex items-center">
                        📊 Revenue Trend & Forecast
                    </h2>
                    <p className="text-gray-400 text-sm mb-4">
                        Historical and Predicted Quarterly Revenue (LKR)
                    </p>
                    {/* Chart placeholder - actual chart integration would go here */}
                    <div className="bg-gray-700 rounded-lg p-4 min-h-[200px] flex items-center justify-center text-gray-500">
                        Chart Area (Integration TBD)
                    </div>
                </div>
                
                {/* Enhanced Prediction Results */}
                {prediction && (
                    <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-blue-400 mb-4">
                            🎯 Enhanced AI Prediction Results
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-gray-700 p-4 rounded-lg text-center">
                                <div className="text-sm text-gray-400">Enhanced Revenue</div>
                                <div className="text-2xl font-bold text-green-400">{formatCurrency(prediction.prediction.enhancedRevenue)}</div>
                                <div className="text-xs text-gray-500 mt-1">Confidence: {(prediction.prediction.confidence * 100).toFixed(1)}%</div>
                            </div>
                            <div className="bg-gray-700 p-4 rounded-lg text-center">
                                <div className="text-sm text-gray-400">Enhanced Profit</div>
                                <div className="text-2xl font-bold text-blue-400">{formatCurrency(prediction.prediction.enhancedProfit)}</div>
                                 <div className="text-xs text-gray-500 mt-1">Season: {prediction.prediction.season}</div>
                            </div>
                            <div className="bg-gray-700 p-4 rounded-lg text-center">
                                <div className="text-sm text-gray-400">Profit Margin</div>
                                <div className="text-2xl font-bold text-purple-400">{prediction.prediction.enhancedMargin}%</div>
                                <div className="text-xs text-gray-500 mt-1">Model: {prediction.modelInfo.version}</div>
                            </div>
                        </div>
                        
                        {/* Business Insights */}
                        {prediction.insights && prediction.insights.length > 0 && (
                            <div>
                                <h4 className="text-md font-semibold text-gray-300 mb-3">💡 Business Insights:</h4>
                                <div className="space-y-2">
                                    {prediction.insights.map((insight, index) => (
                                    <div key={index} className={`p-3 rounded text-sm border-l-4 ${
                                        insight.type === 'positive' ? 'bg-green-900/30 border-green-500 text-green-300' :
                                        insight.type === 'risk' ? 'bg-red-900/30 border-red-500 text-red-300' :
                                        'bg-yellow-900/30 border-yellow-500 text-yellow-300' // opportunity
                                    }`}>
                                        <strong className="font-medium">{insight.category}:</strong> {insight.message} (Impact: {insight.impact})
                                    </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
                 {!prediction && !loadingPrediction && (
                    <div className="text-center text-gray-500 py-12 bg-gray-700/30 rounded-lg">
                        <span className="text-6xl">🔮</span>
                        <p className="text-lg mt-4">Enter parameters and click "Predict Revenue" for AI forecast.</p>
                    </div>
                )}
            </div>
        </div>


        {/* Enhanced Analytics */}
        {analytics && (
          <div className="bg-gray-800 rounded-xl p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              📈 Enhanced Analytics (Last 30 Days)
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-700 p-4 rounded-lg text-center">
                <div className="text-sm text-gray-400">Avg. Revenue</div>
                <div className="text-xl font-bold text-green-400">{formatCurrency(analytics.averageRevenue)}</div>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg text-center">
                <div className="text-sm text-gray-400">Avg. Confidence</div>
                <div className="text-xl font-bold text-blue-400">{analytics.confidenceScore}%</div>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg text-center">
                <div className="text-sm text-gray-400">Revenue Trend</div>
                <div className={`capitalize text-xl font-bold ${
                  analytics.trendDirection === 'growing' ? 'text-green-400' :
                  analytics.trendDirection === 'declining' ? 'text-red-400' : 'text-yellow-400'
                }`}>{analytics.trendDirection}</div>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg text-center">
                <div className="text-sm text-gray-400">Overall Risk</div>
                <div className={`capitalize text-xl font-bold ${
                  analytics.riskLevel === 'low' ? 'text-green-400' :
                  analytics.riskLevel === 'medium' ? 'text-yellow-400' : 'text-red-400'
                }`}>{analytics.riskLevel}</div>
              </div>
            </div>
          </div>
        )}

        {/* Model Information */}
        <div className="bg-gray-800 rounded-xl p-6 shadow-xl">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            🧠 AI Model Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div>
              <div className="bg-blue-600 rounded-full p-3 w-16 h-16 mx-auto mb-3 flex items-center justify-center text-2xl">🎯</div>
              <h3 className="font-semibold text-blue-400">Core Model</h3>
              <p className="text-sm text-gray-400 mt-1">Trained model with 97.9% base accuracy.</p>
            </div>
            <div>
              <div className="bg-green-600 rounded-full p-3 w-16 h-16 mx-auto mb-3 flex items-center justify-center text-2xl">⚡</div>
              <h3 className="font-semibold text-green-400">Enhanced Engine</h3>
              <p className="text-sm text-gray-400 mt-1">Integrates external factors & business intelligence.</p>
            </div>
            <div>
              <div className="bg-purple-600 rounded-full p-3 w-16 h-16 mx-auto mb-3 flex items-center justify-center text-2xl">🚀</div>
              <h3 className="font-semibold text-purple-400">Cloud Infrastructure</h3>
              <p className="text-sm text-gray-400 mt-1">Firebase Functions for real-time processing.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedDashboard;

    