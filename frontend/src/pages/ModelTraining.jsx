import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts'
import { Brain, Play, Trophy, Clock, Database, Zap, CheckCircle2, BarChart3 } from 'lucide-react'

const MODEL_COLORS = {
  'Random Forest': '#10b981',
  'Gradient Boosting': '#f59e0b',
  'Logistic Regression': '#6366f1',
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card p-3 text-sm">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color || entry.fill }} className="font-medium">
          {entry.name}: {typeof entry.value === 'number' ? (entry.value * 100).toFixed(1) + '%' : entry.value}
        </p>
      ))}
    </div>
  )
}

export default function ModelTraining() {
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [training, setTraining] = useState(false)
  const [trainResult, setTrainResult] = useState(null)
  const [progress, setProgress] = useState(0)

  const fetchHistory = async () => {
    try {
      const res = await axios.get('/api/model-history')
      setHistory(res.data)
    } catch (err) {
      console.error('Failed to fetch model history:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchHistory() }, [])

  const handleTrain = async () => {
    setTraining(true)
    setProgress(0)

    // Simulate progress
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 90) { clearInterval(interval); return 90 }
        return p + Math.random() * 15
      })
    }, 300)

    try {
      const res = await axios.post('/api/train')
      clearInterval(interval)
      setProgress(100)
      setTrainResult(res.data)
      toast.success('Models trained successfully!')
      fetchHistory()
    } catch (err) {
      clearInterval(interval)
      setProgress(0)
      toast.error(err.response?.data?.error || 'Training failed')
    } finally {
      setTimeout(() => {
        setTraining(false)
        setProgress(0)
      }, 1000)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    )
  }

  const metrics = history?.current_metrics || trainResult?.results || {}
  const importances = history?.feature_importances || trainResult?.feature_importances || {}

  // Prepare comparison data
  const comparisonData = ['accuracy', 'precision', 'recall', 'f1'].map(metric => {
    const row = { metric: metric.charAt(0).toUpperCase() + metric.slice(1) }
    Object.entries(metrics).forEach(([model, vals]) => {
      row[model] = vals[metric]
    })
    return row
  })

  // Radar data
  const radarData = ['accuracy', 'precision', 'recall', 'f1'].map(metric => {
    const row = { subject: metric.charAt(0).toUpperCase() + metric.slice(1) }
    Object.entries(metrics).forEach(([model, vals]) => {
      row[model] = vals[metric]
    })
    return row
  })

  // Best model
  const bestModel = Object.entries(metrics).reduce((best, [name, vals]) => {
    if (!best || vals.accuracy > best.accuracy) return { name, ...vals }
    return best
  }, null)

  // Feature importances for best model
  const bestImportances = importances[bestModel?.name] || importances['Random Forest'] || {}
  const featureData = Object.entries(bestImportances)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, value]) => ({ name: name.replace(/_/g, ' '), value: parseFloat((value * 100).toFixed(1)) }))

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Model Training</h1>
          <p className="text-gray-400 mt-1">Train and compare ML models for loan approval prediction</p>
        </div>
      </div>

      {/* Train Button + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="glass-card p-6 lg:col-span-1 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center mb-4">
            <Brain className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-white font-semibold mb-2">Train Models</h3>
          <p className="text-gray-400 text-sm mb-5">Retrain all 3 ML models on current data</p>

          {training ? (
            <div className="w-full">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-400">Training...</span>
                <span className="text-emerald-400">{Math.round(progress)}%</span>
              </div>
              <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <button onClick={handleTrain} className="btn-primary flex items-center gap-2 w-full justify-center">
              <Play className="w-4 h-4" /> Start Training
            </button>
          )}
        </div>

        {/* Model cards */}
        {Object.entries(metrics).map(([name, vals]) => (
          <div key={name} className={`glass-card p-5 ${bestModel?.name === name ? 'border-emerald-500/30 pulse-glow' : ''}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: MODEL_COLORS[name] }} />
                <h4 className="text-sm font-semibold text-white">{name}</h4>
              </div>
              {bestModel?.name === name && (
                <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 rounded-full">
                  <Trophy className="w-3 h-3 text-emerald-400" />
                  <span className="text-[10px] text-emerald-400 font-semibold">BEST</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MetricBox label="Accuracy" value={vals.accuracy} color={MODEL_COLORS[name]} />
              <MetricBox label="Precision" value={vals.precision} color={MODEL_COLORS[name]} />
              <MetricBox label="Recall" value={vals.recall} color={MODEL_COLORS[name]} />
              <MetricBox label="F1 Score" value={vals.f1} color={MODEL_COLORS[name]} />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Model Comparison Bar Chart */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-5">Model Comparison</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={comparisonData} barSize={20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="metric" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} domain={[0, 1]}
                tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={(v) => <span className="text-gray-300 text-sm">{v}</span>} />
              {Object.keys(metrics).map((model) => (
                <Bar key={model} dataKey={model} fill={MODEL_COLORS[model]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar Chart */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-5">Performance Radar</h3>
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#374151" />
              <PolarAngleAxis dataKey="subject" stroke="#9ca3af" tick={{ fontSize: 12 }} />
              <PolarRadiusAxis domain={[0, 1]} tick={{ fontSize: 10 }} stroke="#4b5563"
                tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
              {Object.keys(metrics).map((model) => (
                <Radar key={model} name={model} dataKey={model}
                  stroke={MODEL_COLORS[model]} fill={MODEL_COLORS[model]} fillOpacity={0.15}
                  strokeWidth={2} />
              ))}
              <Legend formatter={(v) => <span className="text-gray-300 text-sm">{v}</span>} />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Feature Importance */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold text-white">Feature Importance ({bestModel?.name || 'Best Model'})</h3>
          <span className="text-xs text-gray-400">Top 10 features</span>
        </div>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={featureData} layout="vertical" barSize={18}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
            <XAxis type="number" stroke="#6b7280" tick={{ fontSize: 12 }} unit="%" />
            <YAxis type="category" dataKey="name" stroke="#6b7280" tick={{ fontSize: 11 }} width={130} />
            <Tooltip
              contentStyle={{
                background: '#1f2937', border: '1px solid #374151',
                borderRadius: '12px', color: '#f9fafb'
              }}
              formatter={(value) => `${value}%`}
            />
            <Bar dataKey="value" name="Importance" radius={[0, 6, 6, 0]}>
              {featureData.map((_, i) => (
                <Cell key={i} fill={`hsl(${160 - i * 12}, 70%, 50%)`} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Training History */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-5">Training History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Model</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Accuracy</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Precision</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Recall</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">F1 Score</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Samples</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Trained At</th>
              </tr>
            </thead>
            <tbody>
              {history?.history?.map((h, i) => (
                <tr key={h.id || i} className="border-b border-gray-800/40 hover:bg-gray-800/30 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full"
                        style={{ background: MODEL_COLORS[h.model_name] || '#6b7280' }} />
                      <span className="text-white font-medium">{h.model_name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-emerald-400 font-semibold">{(h.accuracy * 100).toFixed(1)}%</span>
                  </td>
                  <td className="py-3 px-4 text-gray-300">{(h.precision_score * 100).toFixed(1)}%</td>
                  <td className="py-3 px-4 text-gray-300">{(h.recall * 100).toFixed(1)}%</td>
                  <td className="py-3 px-4 text-gray-300">{(h.f1 * 100).toFixed(1)}%</td>
                  <td className="py-3 px-4 text-gray-300">{h.training_samples}</td>
                  <td className="py-3 px-4 text-gray-500 text-xs">
                    {new Date(h.trained_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!history?.history || history.history.length === 0) && (
            <div className="text-center py-12 text-gray-500">
              <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No training history yet. Train models to get started.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MetricBox({ label, value, color }) {
  const pct = (value * 100).toFixed(1)
  return (
    <div className="p-2.5 bg-gray-800/40 rounded-lg text-center">
      <p className="text-[10px] text-gray-500 uppercase tracking-wider">{label}</p>
      <p className="text-lg font-bold mt-0.5" style={{ color }}>{pct}%</p>
    </div>
  )
}
