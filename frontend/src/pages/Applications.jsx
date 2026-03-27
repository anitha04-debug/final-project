import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Search, Filter, ChevronLeft, ChevronRight, Eye, X,
  User, DollarSign, MapPin, GraduationCap, Calendar
} from 'lucide-react'

export default function Applications() {
  const [applications, setApplications] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', property_area: '', education: '' })
  const [selected, setSelected] = useState(null)
  const [showDetail, setShowDetail] = useState(false)

  const fetchApps = async () => {
    setLoading(true)
    try {
      const params = { page, per_page: 12, search, ...filters }
      Object.keys(params).forEach(k => !params[k] && delete params[k])
      const res = await axios.get('/api/applications', { params })
      setApplications(res.data.applications)
      setTotal(res.data.total)
      setTotalPages(res.data.total_pages)
    } catch (err) {
      console.error('Failed to fetch applications:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchApps() }, [page, filters])

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    fetchApps()
  }

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const clearFilters = () => {
    setFilters({ status: '', property_area: '', education: '' })
    setSearch('')
    setPage(1)
  }

  const DetailModal = ({ app }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={() => setShowDetail(false)}>
      <div className="glass-card p-8 max-w-lg w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">Application #{app.id}</h3>
          <button onClick={() => setShowDetail(false)}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className={`text-center py-4 mb-6 rounded-xl ${
          app.status === 'Approved' ? 'bg-emerald-500/10 border border-emerald-500/20' :
          app.status === 'Rejected' ? 'bg-red-500/10 border border-red-500/20' :
          'bg-amber-500/10 border border-amber-500/20'
        }`}>
          <span className={`text-2xl font-bold ${
            app.status === 'Approved' ? 'text-emerald-400' :
            app.status === 'Rejected' ? 'text-red-400' : 'text-amber-400'
          }`}>{app.status}</span>
          {app.confidence && (
            <p className="text-sm text-gray-400 mt-1">Confidence: {(app.confidence * 100).toFixed(0)}%</p>
          )}
        </div>

        <div className="space-y-4">
          <DetailRow icon={User} label="Applicant" value={app.applicant_name} />
          <DetailRow icon={User} label="Gender" value={app.gender} />
          <DetailRow icon={User} label="Married" value={app.married} />
          <DetailRow icon={User} label="Dependents" value={app.dependents} />
          <DetailRow icon={GraduationCap} label="Education" value={app.education} />
          <DetailRow icon={DollarSign} label="Applicant Income" value={`$${app.applicant_income?.toLocaleString()}`} />
          <DetailRow icon={DollarSign} label="Co-applicant Income" value={`$${app.coapplicant_income?.toLocaleString()}`} />
          <DetailRow icon={DollarSign} label="Loan Amount" value={`$${(app.loan_amount * 1000)?.toLocaleString()}`} />
          <DetailRow icon={Calendar} label="Loan Term" value={`${app.loan_term} months`} />
          <DetailRow icon={MapPin} label="Property Area" value={app.property_area} />
          <DetailRow icon={Calendar} label="Applied On" value={new Date(app.created_at).toLocaleDateString()} />
        </div>
      </div>
    </div>
  )

  const DetailRow = ({ icon: Icon, label, value }) => (
    <div className="flex items-center justify-between py-2 border-b border-gray-800/50">
      <div className="flex items-center gap-2 text-gray-400">
        <Icon className="w-4 h-4" />
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-sm text-white font-medium">{value}</span>
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Applications</h1>
        <p className="text-gray-400 mt-1">Browse and filter all loan applications ({total} total)</p>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearch} className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input type="text" placeholder="Search by name or email..."
                className="input-field pl-10 py-2.5 text-sm" value={search}
                onChange={e => setSearch(e.target.value)} />
            </div>
          </form>

          <select className="select-field py-2.5 text-sm w-40" value={filters.status}
            onChange={e => updateFilter('status', e.target.value)}>
            <option value="">All Status</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Pending">Pending</option>
          </select>

          <select className="select-field py-2.5 text-sm w-40" value={filters.property_area}
            onChange={e => updateFilter('property_area', e.target.value)}>
            <option value="">All Areas</option>
            <option value="Urban">Urban</option>
            <option value="Semiurban">Semiurban</option>
            <option value="Rural">Rural</option>
          </select>

          <select className="select-field py-2.5 text-sm w-44" value={filters.education}
            onChange={e => updateFilter('education', e.target.value)}>
            <option value="">All Education</option>
            <option value="Graduate">Graduate</option>
            <option value="Not Graduate">Not Graduate</option>
          </select>

          {(filters.status || filters.property_area || filters.education || search) && (
            <button onClick={clearFilters}
              className="flex items-center gap-1 px-3 py-2.5 text-sm text-gray-400 hover:text-white
                bg-gray-800 rounded-xl border border-gray-700 transition-colors">
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-900/50">
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">ID</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Applicant</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Income</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Loan Amt</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Area</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Education</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Status</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Confidence</th>
                  <th className="text-left py-4 px-4 text-gray-400 font-medium">Date</th>
                  <th className="text-left py-4 px-2 text-gray-400 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id} className="border-b border-gray-800/40 hover:bg-gray-800/30 transition-colors">
                    <td className="py-3.5 px-4 text-gray-500 font-mono text-xs">#{app.id}</td>
                    <td className="py-3.5 px-4">
                      <p className="text-white font-medium">{app.applicant_name}</p>
                      <p className="text-gray-500 text-xs">{app.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-gray-300">${app.applicant_income?.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-gray-300">${(app.loan_amount * 1000)?.toLocaleString()}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                        bg-gray-800 text-gray-300 border border-gray-700">
                        {app.property_area}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-300 text-xs">{app.education}</td>
                    <td className="py-3.5 px-4">
                      <span className={
                        app.status === 'Approved' ? 'badge-approved' :
                        app.status === 'Rejected' ? 'badge-rejected' : 'badge-pending'
                      }>{app.status}</span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-300">
                      {app.confidence ? (
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${
                              app.status === 'Approved' ? 'bg-emerald-500' : 'bg-red-500'
                            }`} style={{ width: `${app.confidence * 100}%` }} />
                          </div>
                          <span className="text-xs">{(app.confidence * 100).toFixed(0)}%</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 text-xs">
                      {new Date(app.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-2">
                      <button onClick={() => { setSelected(app); setShowDetail(true) }}
                        className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-4 border-t border-gray-800">
          <p className="text-sm text-gray-400">
            Showing {((page - 1) * 12) + 1}-{Math.min(page * 12, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30
                hover:bg-gray-700 transition-colors disabled:hover:bg-gray-800">
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i
              if (pageNum > totalPages) return null
              return (
                <button key={pageNum} onClick={() => setPage(pageNum)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors
                    ${pageNum === page
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                      : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                    }`}>
                  {pageNum}
                </button>
              )
            })}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30
                hover:bg-gray-700 transition-colors disabled:hover:bg-gray-800">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {showDetail && selected && <DetailModal app={selected} />}
    </div>
  )
}
