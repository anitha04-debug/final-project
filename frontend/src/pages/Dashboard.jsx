import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import {
  Users, TrendingUp, DollarSign, ShieldX, Activity, ArrowUpRight, ArrowDownRight
} from 'lucide-react'

const COLORS = ['#10b981', '#f59e0b', '#6366f1']

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, analyticsRes] = await Promise.all([
          axios.get('http://localhost:5002/api/dashboard'),
          axios.get('http://localhost:5002/api/analytics'),
        ])

        console.log("Dashboard:", dashRes.data)
        console.log("Analytics:", analyticsRes.data)

        setData(dashRes.data)
        setAnalytics(analyticsRes.data)

      } catch (err) {
        console.error('❌ Failed to fetch dashboard data:', err)
        alert("Backend not running or API error")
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

  if (!data) {
    return <div className="text-center text-red-400">No data available</div>
  }

  const statCards = [
    {
      label: 'Total Applications',
      value: data.total_applications?.toLocaleString() || 0,
      icon: Users,
      change: '+12.5%',
      positive: true,
    },
    {
      label: 'Approval Rate',
      value: `${data.approval_rate || 0}%`,
      icon: TrendingUp,
      change: '+3.2%',
      positive: true,
    },
    {
      label: 'Avg Loan Amount',
      value: `$${(data.avg_loan_amount * 1000 || 0).toLocaleString()}`,
      icon: DollarSign,
      change: '+5.8%',
      positive: true,
    },
    {
      label: 'Rejection Rate',
      value: `${data.rejection_rate || 0}%`,
      icon: ShieldX,
      change: '-3.2%',
      positive: false,
    },
  ]

  const pieData = analytics?.by_property_area?.map(item => ({
    name: item.area,
    value: item.total
  })) || []

  return (
    <div className="space-y-8">

      <h1 className="text-3xl font-bold text-white">Dashboard</h1>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, i) => (
          <div key={i} className="p-4 bg-gray-900 rounded-xl">
            <card.icon className="text-white mb-2" />
            <p className="text-xl text-white">{card.value}</p>
            <p className="text-gray-400 text-sm">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Pie Chart */}
      <div className="bg-gray-900 p-6 rounded-xl">
        <h3 className="text-white mb-4">Property Area</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={pieData} dataKey="value">
              {pieData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

    </div>
  )
}