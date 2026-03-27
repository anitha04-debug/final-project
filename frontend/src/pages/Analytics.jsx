import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, RadialBarChart, RadialBar,
  AreaChart, Area
} from 'recharts'
import { BarChart3, TrendingUp, Users, CreditCard } from 'lucide-react'

const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card p-3 text-sm">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color || entry.fill }} className="font-medium">
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  )
}

export default function Analytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get('/api/analytics')
        setData(res.data)
      } catch (err) {
        console.error('Failed to fetch analytics:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (!data) return null

  const educationData = data.by_education?.map(e => ({
    name: e.education,
    'Approval Rate': e.rate,
    total: e.total,
    approved: e.approved,
  })) || []

  const areaData = data.by_property_area?.map(a => ({
    name: a.area,
    'Approval Rate': a.rate,
    total: a.total,
    approved: a.approved,
  })) || []

  const genderData = data.by_gender?.map(g => ({
    name: g.gender,
    'Approval Rate': g.rate,
    total: g.total,
    approved: g.approved,
  })) || []

  const creditData = data.credit_history_impact?.map(c => ({
    name: c.credit_history,
    approved: c.approved,
    rejected: c.rejected,
    rate: c.rate,
  })) || []

  const maritalData = data.by_marital_status?.map(m => ({
    name: m.status,
    value: m.total,
    rate: m.rate,
  })) || []

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Analytics</h1>
        <p className="text-gray-400 mt-1">Deep insights into loan approval patterns</p>
      </div>

      {/* Row 1: Approval by Education + Property Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 rounded-lg bg-blue-500/15">
              <BarChart3 className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Approval by Education</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={educationData} barSize={50}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} unit="%" />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Approval Rate" radius={[8, 8, 0, 0]}>
                {educationData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 flex gap-4 justify-center">
            {educationData.map((e, i) => (
              <div key={i} className="text-center">
                <p className="text-xs text-gray-400">{e.name}</p>
                <p className="text-sm font-semibold" style={{ color: COLORS[i] }}>{e['Approval Rate']}%</p>
                <p className="text-xs text-gray-500">{e.approved}/{e.total} approved</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 rounded-lg bg-emerald-500/15">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Approval by Property Area</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={areaData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} unit="%" />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Approval Rate" radius={[8, 8, 0, 0]}>
                {areaData.map((_, i) => (
                  <Cell key={i} fill={['#10b981', '#f59e0b', '#6366f1'][i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 flex gap-6 justify-center">
            {areaData.map((a, i) => (
              <div key={i} className="text-center">
                <p className="text-xs text-gray-400">{a.name}</p>
                <p className="text-sm font-semibold" style={{ color: ['#10b981', '#f59e0b', '#6366f1'][i] }}>
                  {a['Approval Rate']}%
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Gender Distribution + Credit History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 rounded-lg bg-purple-500/15">
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Approval by Gender</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={genderData} cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                dataKey="Approval Rate" paddingAngle={5} strokeWidth={0}>
                {genderData.map((_, i) => (
                  <Cell key={i} fill={['#6366f1', '#ec4899'][i]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#1f2937', border: '1px solid #374151',
                  borderRadius: '12px', color: '#f9fafb'
                }}
                formatter={(value) => `${value}%`}
              />
              <Legend
                verticalAlign="bottom"
                formatter={(value) => <span className="text-gray-300 text-sm">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex gap-6 justify-center mt-2">
            {genderData.map((g, i) => (
              <div key={i} className="text-center">
                <p className="text-2xl font-bold" style={{ color: ['#6366f1', '#ec4899'][i] }}>
                  {g['Approval Rate']}%
                </p>
                <p className="text-xs text-gray-400">{g.approved}/{g.total} approved</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 rounded-lg bg-amber-500/15">
              <CreditCard className="w-4 h-4 text-amber-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Credit History Impact</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={creditData} barSize={45}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) => <span className="text-gray-300 text-sm">{value}</span>}
              />
              <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[4, 4, 0, 0]} stackId="a" />
              <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[4, 4, 0, 0]} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 flex gap-6 justify-center">
            {creditData.map((c, i) => (
              <div key={i} className="text-center px-6 py-3 bg-gray-800/40 rounded-xl">
                <p className="text-sm text-gray-400">{c.name} Credit</p>
                <p className="text-2xl font-bold text-emerald-400">{c.rate}%</p>
                <p className="text-xs text-gray-500">approval rate</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Income Distribution + Loan Amount Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-5">Income Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.income_distribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="range" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={(v) => <span className="text-gray-300 text-sm">{v}</span>} />
              <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[3, 3, 0, 0]} stackId="a" />
              <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[3, 3, 0, 0]} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-5">Loan Amount Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data.loan_distribution}>
              <defs>
                <linearGradient id="loanApproved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="loanRejected" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="range" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={(v) => <span className="text-gray-300 text-sm">{v}</span>} />
              <Area type="monotone" dataKey="approved" name="Approved" stroke="#10b981"
                strokeWidth={2} fill="url(#loanApproved)" />
              <Area type="monotone" dataKey="rejected" name="Rejected" stroke="#ef4444"
                strokeWidth={2} fill="url(#loanRejected)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Marital Status */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-5">Marital Status Comparison</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {maritalData.map((m, i) => (
            <div key={i} className="flex items-center gap-6 p-5 bg-gray-800/30 rounded-xl">
              <div className="relative w-24 h-24">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#1f2937" strokeWidth="10" />
                  <circle cx="50" cy="50" r="40" fill="none"
                    stroke={i === 0 ? '#10b981' : '#6366f1'}
                    strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${m.rate * 2.51} ${251 - m.rate * 2.51}`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-white">{m.rate}%</span>
                </div>
              </div>
              <div>
                <p className="text-xl font-semibold text-white">{m.name}</p>
                <p className="text-gray-400 text-sm">{m.value} applicants</p>
                <p className="text-gray-500 text-xs mt-1">Approval Rate</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
