// src/app/ai-predictions/page.tsx
'use client';

import React, { useState, useEffect, type FC } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '@/lib/firebase'; // Import your Firebase app instance
import { 
  TrendingUp, DollarSign, Users, Zap, Brain, 
  BarChart3, Calculator, PieChart, Lightbulb 
} from 'lucide-react';

interface InputData {
  productCount: number;
  laborCount: number;
  laborSalary: number;
  utilityExpenses: number;
  salesMarketing: number;
  month: number;
}

interface PredictionResult {
  revenue: number;
  profit: number;
  margin: number;
  season: string;
  laborEfficiency: number;
  totalExpenses: number;
  revenuePerUnit: number;
}

interface PredictionResponse {
  success: boolean;
  prediction: PredictionResult;
  confidence: number;
  timestamp: string;
  modelInfo: {
    type: string;
    accuracy: string;
    features: number;
  };
}

interface AnalyticsData {
  totalPredictions: number;
  averageRevenue: number;
  averageProfit: number;
  averageMargin: number;
  peakSeasonCount: number;
  slowSeasonCount: number;
  mostCommonProductCount?: number; // Optional as it was not used in reduce
}

interface HistoryItem {
  id: string;
  input: InputData;
  prediction: PredictionResult;
  timestamp: string | null;
  userId?: string;
  modelAccuracy?: string;
}

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: FC<React.SVGProps<SVGSVGElement>>; // Lucide icons are FCs
  color: string;
  subtitle?: string;
}

const AIPredictionPage: React.FC = () => {
  const [inputData, setInputData] = useState<InputData>({
    productCount: 160000,
    laborCount: 450,
    laborSalary: 13500000,
    utilityExpenses: 850000,
    salesMarketing: 950000,
    month: new Date().getMonth() + 1
  });

  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const functionsInstance = getFunctions(app); // Use your imported app instance

  // Get AI prediction
  const getPrediction = async () => {
    setLoading(true);
    setError(null);

    try {
      const predictRevenueFunc = httpsCallable<InputData, PredictionResponse>(functionsInstance, 'predictRevenue');
      const result = await predictRevenueFunc(inputData);

      if (result.data.success) {
        setPrediction(result.data);
        loadPredictionHistory(); // Refresh history
      } else {
        setError('Prediction failed. Please check the details.');
      }
    } catch (err: any) {
      console.error('Prediction error:', err);
      setError('Failed to get prediction: ' + (err.message || 'Unknown error'));
    }
    setLoading(false);
  };

  // Load analytics
  const loadAnalytics = async () => {
    try {
      const getBusinessAnalyticsFunc = httpsCallable<{days: number}, {success: boolean, analytics: AnalyticsData}>(functionsInstance, 'getBusinessAnalytics');
      const result = await getBusinessAnalyticsFunc({ days: 30 });

      if (result.data.success) {
        setAnalytics(result.data.analytics);
      }
    } catch (err: any) {
      console.error('Analytics error:', err);
    }
  };

  // Load prediction history
  const loadPredictionHistory = async () => {
    try {
      const getPredictionHistoryFunc = httpsCallable<{limit: number}, {success: boolean, predictions: HistoryItem[]}>(functionsInstance, 'getPredictionHistory');
      const result = await getPredictionHistoryFunc({ limit: 10 });

      if (result.data.success) {
        setHistory(result.data.predictions);
      }
    } catch (err: any) {
      console.error('History error:', err);
    }
  };

  useEffect(() => {
    loadAnalytics();
    loadPredictionHistory();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const MetricCard: React.FC<MetricCardProps> = ({ title, value, icon: Icon, color, subtitle }) => (
    <div className="bg-card rounded-xl shadow-lg p-6 border-l-4 hover:shadow-xl transition-shadow duration-300" style={{ borderLeftColor: color }}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold text-foreground">{String(value)}</p>
          {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className="p-3 rounded-full" style={{ backgroundColor: color + '20' }}>
          <Icon className="h-8 w-8" style={{ color }} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 text-foreground">
      {/* Header */}
      <div className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between">
            <div className="mb-4 sm:mb-0">
              <h1 className="text-3xl font-bold text-foreground flex items-center">
                <Brain className="h-8 w-8 text-primary mr-3" />
                LankaForecaster AI
              </h1>
              <p className="text-muted-foreground mt-1">
                AI-Powered Revenue Forecasting with High Accuracy
              </p>
            </div>
            <div className="bg-green-100 px-4 py-2 rounded-full">
              <span className="text-green-800 font-semibold">🎯 High Accuracy Model</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Analytics Dashboard */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <MetricCard
              title="Avg Revenue Forecast"
              value={formatCurrency(analytics.averageRevenue)}
              icon={DollarSign}
              color="#10B981" // Green
              subtitle="Last 30 days"
            />
            <MetricCard
              title="Avg Profit Forecast"
              value={formatCurrency(analytics.averageProfit)}
              icon={TrendingUp}
              color="#3B82F6" // Blue
              subtitle={`${analytics.averageMargin}% margin`}
            />
            <MetricCard
              title="Total Predictions Run"
              value={analytics.totalPredictions.toLocaleString()}
              icon={Calculator}
              color="#F59E0B" // Amber
              subtitle="AI predictions made"
            />
            <MetricCard
              title="Peak Season Usage"
              value={`${analytics.peakSeasonCount} / ${analytics.totalPredictions}`}
              icon={Zap}
              color="#8B5CF6" // Purple
              subtitle="Seasonal analysis"
            />
          </div>
        )}

        {/* Main Prediction Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Input Panel */}
          <div className="lg:col-span-1">
            <div className="bg-card rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-foreground mb-6 flex items-center">
                <Users className="h-6 w-6 text-primary mr-2" />
                Business Parameters
              </h2>

              <div className="space-y-4">
                <div>
                  <label htmlFor="productCount" className="block text-sm font-medium text-muted-foreground mb-1">
                    Product Count (Units)
                  </label>
                  <input
                    id="productCount"
                    type="number"
                    value={inputData.productCount}
                    onChange={(e) => setInputData({
                      ...inputData,
                      productCount: parseInt(e.target.value, 10) || 0
                    })}
                    className="w-full p-3 border border-input bg-background rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                    placeholder="160,000"
                  />
                </div>

                <div>
                  <label htmlFor="laborCount" className="block text-sm font-medium text-muted-foreground mb-1">
                    Labor Count
                  </label>
                  <input
                    id="laborCount"
                    type="number"
                    value={inputData.laborCount}
                    onChange={(e) => setInputData({
                      ...inputData,
                      laborCount: parseInt(e.target.value, 10) || 0
                    })}
                    className="w-full p-3 border border-input bg-background rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                    placeholder="450"
                  />
                </div>

                <div>
                  <label htmlFor="laborSalary" className="block text-sm font-medium text-muted-foreground mb-1">
                    Labor Salary (LKR)
                  </label>
                  <input
                    id="laborSalary"
                    type="number"
                    value={inputData.laborSalary}
                    onChange={(e) => setInputData({
                      ...inputData,
                      laborSalary: parseInt(e.target.value, 10) || 0
                    })}
                    className="w-full p-3 border border-input bg-background rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                    placeholder="13,500,000"
                  />
                </div>

                <div>
                  <label htmlFor="utilityExpenses" className="block text-sm font-medium text-muted-foreground mb-1">
                    Utility Expenses (LKR)
                  </label>
                  <input
                    id="utilityExpenses"
                    type="number"
                    value={inputData.utilityExpenses}
                    onChange={(e) => setInputData({
                      ...inputData,
                      utilityExpenses: parseInt(e.target.value, 10) || 0
                    })}
                    className="w-full p-3 border border-input bg-background rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                    placeholder="850,000"
                  />
                </div>

                <div>
                  <label htmlFor="salesMarketing" className="block text-sm font-medium text-muted-foreground mb-1">
                    Sales & Marketing (LKR)
                  </label>
                  <input
                    id="salesMarketing"
                    type="number"
                    value={inputData.salesMarketing}
                    onChange={(e) => setInputData({
                      ...inputData,
                      salesMarketing: parseInt(e.target.value, 10) || 0
                    })}
                    className="w-full p-3 border border-input bg-background rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                    placeholder="950,000"
                  />
                </div>

                <div>
                  <label htmlFor="month" className="block text-sm font-medium text-muted-foreground mb-1">
                    Month
                  </label>
                  <select
                    id="month"
                    value={inputData.month}
                    onChange={(e) => setInputData({
                      ...inputData,
                      month: parseInt(e.target.value, 10)
                    })}
                    className="w-full p-3 border border-input bg-background rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  >
                    {[...Array(12)].map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })} {/* Use a fixed year for consistent month names */}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={getPrediction}
                  disabled={loading}
                  className="w-full bg-primary text-primary-foreground py-3 px-6 rounded-lg hover:bg-primary/90 disabled:opacity-50 transition duration-200 font-semibold flex items-center justify-center"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground mr-2"></div>
                  ) : (
                    <Brain className="h-5 w-5 mr-2" />
                  )}
                  {loading ? 'AI Processing...' : 'Get AI Prediction'}
                </button>
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2">
            <div className="bg-card rounded-xl shadow-lg p-6 mb-6">
              <h2 className="text-xl font-bold text-foreground mb-6 flex items-center">
                <TrendingUp className="h-6 w-6 text-green-500 mr-2" />
                AI Prediction Results
              </h2>

              {error && (
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 mb-4">
                  <p className="text-destructive">{error}</p>
                </div>
              )}

              {prediction ? (
                <div className="space-y-6">
                  {/* Main Results */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-green-500/10 rounded-lg p-6 text-center border border-green-500/30">
                      <DollarSign className="h-8 w-8 text-green-500 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground mb-1">Predicted Revenue</p>
                      <p className="text-2xl font-bold text-foreground">
                        {formatCurrency(prediction.prediction.revenue)}
                      </p>
                    </div>

                    <div className="bg-blue-500/10 rounded-lg p-6 text-center border border-blue-500/30">
                      <TrendingUp className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground mb-1">Predicted Profit</p>
                      <p className="text-2xl font-bold text-foreground">
                        {formatCurrency(prediction.prediction.profit)}
                      </p>
                    </div>

                    <div className="bg-purple-500/10 rounded-lg p-6 text-center border border-purple-500/30">
                      <PieChart className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground mb-1">Profit Margin</p>
                      <p className="text-2xl font-bold text-foreground">
                        {prediction.prediction.margin}%
                      </p>
                    </div>
                  </div>

                  {/* Business Insights */}
                  <div className="bg-amber-500/10 rounded-lg p-6 border border-amber-500/30">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                      <Lightbulb className="h-5 w-5 mr-2 text-amber-500" />
                      Business Insights
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-muted-foreground">Season:</span>
                        <p className="text-foreground">{prediction.prediction.season}</p>
                      </div>
                      <div>
                        <span className="font-medium text-muted-foreground">Labor Efficiency:</span>
                        <p className="text-foreground">{prediction.prediction.laborEfficiency} units/worker</p>
                      </div>
                      <div>
                        <span className="font-medium text-muted-foreground">Revenue/Unit:</span>
                        <p className="text-foreground">{formatCurrency(prediction.prediction.revenuePerUnit)}</p>
                      </div>
                       <div>
                        <span className="font-medium text-muted-foreground">Total Expenses:</span>
                        <p className="text-foreground">{formatCurrency(prediction.prediction.totalExpenses)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Model Info */}
                  <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
                    <p className="text-sm text-foreground flex items-center">
                      <Brain className="h-4 w-4 mr-2 text-primary" />
                      <strong>AI Model:</strong> {prediction.modelInfo.type} with {prediction.modelInfo.accuracy} accuracy.
                      Confidence: {(prediction.confidence * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-12">
                  <Brain className="h-16 w-16 mx-auto mb-4 text-border" />
                  <p className="text-lg">Enter your business parameters and click "Get AI Prediction"</p>
                  <p className="text-sm mt-2">Our AI will analyze your data instantly.</p>
                </div>
              )}
            </div>

            {/* Prediction History */}
            {history.length > 0 && (
              <div className="bg-card rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-foreground mb-4 flex items-center">
                  <BarChart3 className="h-5 w-5 text-primary mr-2" />
                  Recent Predictions
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {history.slice(0, 10).map((pred, index) => (
                    <div key={pred.id || index} className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {pred.input?.productCount?.toLocaleString()} units • {pred.prediction?.season} season
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {pred.timestamp ? new Date(pred.timestamp).toLocaleDateString() : 'Recent'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-green-600">
                          {formatCurrency(pred.prediction?.revenue || 0)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {pred.prediction?.margin || 0}% margin
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIPredictionPage;
