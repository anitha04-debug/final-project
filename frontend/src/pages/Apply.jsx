import { useState, useMemo } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import {
  User, Briefcase, DollarSign, Home, Send, CheckCircle2, XCircle,
  Calculator, ChevronRight, Sparkles
} from 'lucide-react'

const initialForm = {
  applicant_name: '',
  email: '',
  gender: 'Male',
  married: 'No',
  dependents: '0',
  education: 'Graduate',
  self_employed: 'No',
  applicant_income: 5000,
  coapplicant_income: 0,
  loan_amount: 150,
  loan_term: 360,
  credit_history: 1,
  property_area: 'Urban',
}

export default function Apply() {
  const [form, setForm] = useState(initialForm)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(0)

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const emi = useMemo(() => {
    const P = form.loan_amount * 1000
    const r = 0.085 / 12
    const n = form.loan_term
    if (!P || !n) return 0
    const emiVal = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
    return Math.round(emiVal)
  }, [form.loan_amount, form.loan_term])

  const totalPayment = emi * form.loan_term
  const totalInterest = totalPayment - form.loan_amount * 1000

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.applicant_name.trim()) {
      toast.error('Please enter applicant name')
      return
    }
    setLoading(true)
    try {
      const res = await axios.post('/api/predict', form)
      setResult(res.data)
      toast.success('Prediction complete!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setForm(initialForm)
    setResult(null)
    setStep(0)
  }

  const sections = [
    { icon: User, title: 'Personal Info', color: 'emerald' },
    { icon: Briefcase, title: 'Employment & Education', color: 'blue' },
    { icon: DollarSign, title: 'Financial Details', color: 'amber' },
    { icon: Home, title: 'Loan & Property', color: 'purple' },
  ]

  // Confidence gauge component
  const ConfidenceGauge = ({ value, isApproved }) => {
    const percentage = Math.round(value * 100)
    const radius = 45
    const circumference = 2 * Math.PI * radius
    const dashOffset = circumference - (percentage / 100) * circumference
    const color = isApproved ? '#10b981' : '#ef4444'

    return (
      <div className="relative w-40 h-40 mx-auto">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#1f2937" strokeWidth="8" />
          <circle cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth="8"
            strokeLinecap="round" strokeDasharray={circumference}
            strokeDashoffset={dashOffset} className="gauge-circle" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{percentage}%</span>
          <span className="text-xs text-gray-400">Confidence</span>
        </div>
      </div>
    )
  }

  if (result) {
    const isApproved = result.prediction === 'Approved'
    return (
      <div className="max-w-2xl mx-auto space-y-8 animate-fade-in-up">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white">Prediction Result</h1>
          <p className="text-gray-400 mt-1">ML-powered loan approval analysis</p>
        </div>

        <div className={`glass-card p-8 text-center ${isApproved ? 'border-emerald-500/30' : 'border-red-500/30'}`}>
          <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6
            ${isApproved ? 'bg-emerald-500/15' : 'bg-red-500/15'}`}>
            {isApproved
              ? <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              : <XCircle className="w-10 h-10 text-red-400" />}
          </div>

          <h2 className={`text-4xl font-bold mb-2 ${isApproved ? 'text-emerald-400' : 'text-red-400'}`}>
            Loan {result.prediction}
          </h2>
          <p className="text-gray-400 mb-8">
            {isApproved
              ? 'Congratulations! Your loan application has a high chance of approval.'
              : 'Unfortunately, your loan application may face challenges.'}
          </p>

          <ConfidenceGauge value={result.confidence} isApproved={isApproved} />

          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className="p-4 bg-gray-800/50 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">Model Used</p>
              <p className="text-sm font-semibold text-white">{result.model_used}</p>
            </div>
            <div className="p-4 bg-gray-800/50 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">Loan Amount</p>
              <p className="text-sm font-semibold text-white">
                ${(result.details?.loan_amount * 1000)?.toLocaleString()}
              </p>
            </div>
            <div className="p-4 bg-gray-800/50 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">Total Income</p>
              <p className="text-sm font-semibold text-white">
                ${result.details?.total_income?.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="mt-8 flex gap-4 justify-center">
            <button onClick={resetForm} className="btn-primary">
              Apply Again
            </button>
            <button onClick={() => window.location.href = '/applications'} className="btn-secondary">
              View Applications
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Apply for Loan</h1>
        <p className="text-gray-400 mt-1">Fill in details to get instant ML-powered approval prediction</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2">
        {sections.map((s, i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <button
              onClick={() => setStep(i)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all w-full
                ${step === i
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : step > i
                    ? 'bg-gray-800/50 text-emerald-400/60 border border-gray-700/50'
                    : 'bg-gray-800/30 text-gray-500 border border-gray-800/50'
                }`}
            >
              <s.icon className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">{s.title}</span>
              <span className="sm:hidden">{i + 1}</span>
            </button>
            {i < sections.length - 1 && <ChevronRight className="w-4 h-4 text-gray-600 flex-shrink-0" />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 0: Personal Info */}
        {step === 0 && (
          <div className="glass-card p-6 space-y-5 animate-fade-in-up">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-400" /> Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Full Name *</label>
                <input type="text" className="input-field" placeholder="Enter full name"
                  value={form.applicant_name} onChange={e => update('applicant_name', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Email</label>
                <input type="email" className="input-field" placeholder="email@example.com"
                  value={form.email} onChange={e => update('email', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Gender</label>
                <select className="select-field" value={form.gender} onChange={e => update('gender', e.target.value)}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Marital Status</label>
                <select className="select-field" value={form.married} onChange={e => update('married', e.target.value)}>
                  <option value="Yes">Married</option>
                  <option value="No">Single</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Dependents</label>
                <select className="select-field" value={form.dependents} onChange={e => update('dependents', e.target.value)}>
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3+">3+</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setStep(1)} className="btn-primary flex items-center gap-2">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Employment */}
        {step === 1 && (
          <div className="glass-card p-6 space-y-5 animate-fade-in-up">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-400" /> Employment & Education
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Education</label>
                <select className="select-field" value={form.education} onChange={e => update('education', e.target.value)}>
                  <option value="Graduate">Graduate</option>
                  <option value="Not Graduate">Not Graduate</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Self Employed</label>
                <select className="select-field" value={form.self_employed} onChange={e => update('self_employed', e.target.value)}>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Credit History</label>
                <select className="select-field" value={form.credit_history} onChange={e => update('credit_history', Number(e.target.value))}>
                  <option value={1}>Good (Meets Guidelines)</option>
                  <option value={0}>Bad (Does Not Meet)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(0)} className="btn-secondary">Back</button>
              <button type="button" onClick={() => setStep(2)} className="btn-primary flex items-center gap-2">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Financial */}
        {step === 2 && (
          <div className="glass-card p-6 space-y-5 animate-fade-in-up">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-400" /> Financial Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Applicant Income: <span className="text-emerald-400 font-semibold">${form.applicant_income.toLocaleString()}</span>
                </label>
                <input type="range" min="500" max="50000" step="500"
                  value={form.applicant_income}
                  onChange={e => update('applicant_income', Number(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
                    [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:cursor-pointer
                    [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-emerald-500/30"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>$500</span><span>$50,000</span>
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Co-applicant Income: <span className="text-cyan-400 font-semibold">${form.coapplicant_income.toLocaleString()}</span>
                </label>
                <input type="range" min="0" max="30000" step="500"
                  value={form.coapplicant_income}
                  onChange={e => update('coapplicant_income', Number(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
                    [&::-webkit-slider-thumb]:bg-cyan-500 [&::-webkit-slider-thumb]:cursor-pointer
                    [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-cyan-500/30"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>$0</span><span>$30,000</span>
                </div>
              </div>
            </div>

            {/* EMI Calculator */}
            <div className="p-5 bg-gray-800/40 rounded-xl border border-gray-700/40">
              <div className="flex items-center gap-2 mb-4">
                <Calculator className="w-5 h-5 text-amber-400" />
                <h4 className="text-sm font-semibold text-white">Real-time EMI Calculator</h4>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-gray-900/60 rounded-lg">
                  <p className="text-xs text-gray-400 mb-1">Monthly EMI</p>
                  <p className="text-xl font-bold text-emerald-400">${emi.toLocaleString()}</p>
                </div>
                <div className="text-center p-3 bg-gray-900/60 rounded-lg">
                  <p className="text-xs text-gray-400 mb-1">Total Payment</p>
                  <p className="text-xl font-bold text-blue-400">${totalPayment.toLocaleString()}</p>
                </div>
                <div className="text-center p-3 bg-gray-900/60 rounded-lg">
                  <p className="text-xs text-gray-400 mb-1">Total Interest</p>
                  <p className="text-xl font-bold text-amber-400">${totalInterest.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary">Back</button>
              <button type="button" onClick={() => setStep(3)} className="btn-primary flex items-center gap-2">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Loan & Property */}
        {step === 3 && (
          <div className="glass-card p-6 space-y-5 animate-fade-in-up">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Home className="w-5 h-5 text-purple-400" /> Loan & Property Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Loan Amount (thousands): <span className="text-purple-400 font-semibold">${(form.loan_amount * 1000).toLocaleString()}</span>
                </label>
                <input type="range" min="10" max="700" step="5"
                  value={form.loan_amount}
                  onChange={e => update('loan_amount', Number(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer
                    [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
                    [&::-webkit-slider-thumb]:bg-purple-500 [&::-webkit-slider-thumb]:cursor-pointer
                    [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-purple-500/30"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>$10K</span><span>$700K</span>
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Loan Term (months)</label>
                <select className="select-field" value={form.loan_term} onChange={e => update('loan_term', Number(e.target.value))}>
                  <option value={60}>60 months (5 years)</option>
                  <option value={84}>84 months (7 years)</option>
                  <option value={120}>120 months (10 years)</option>
                  <option value={180}>180 months (15 years)</option>
                  <option value={240}>240 months (20 years)</option>
                  <option value={300}>300 months (25 years)</option>
                  <option value={360}>360 months (30 years)</option>
                  <option value={480}>480 months (40 years)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Property Area</label>
                <select className="select-field" value={form.property_area} onChange={e => update('property_area', e.target.value)}>
                  <option value="Urban">Urban</option>
                  <option value="Semiurban">Semiurban</option>
                  <option value="Rural">Rural</option>
                </select>
              </div>
            </div>

            {/* Summary */}
            <div className="p-5 bg-gradient-to-r from-emerald-500/5 to-cyan-500/5 rounded-xl border border-emerald-500/10">
              <h4 className="text-sm font-semibold text-white mb-3">Application Summary</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <p className="text-gray-400">Name</p>
                  <p className="text-white font-medium">{form.applicant_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-gray-400">Total Income</p>
                  <p className="text-white font-medium">${(form.applicant_income + form.coapplicant_income).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-400">Loan Amount</p>
                  <p className="text-white font-medium">${(form.loan_amount * 1000).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-400">Monthly EMI</p>
                  <p className="text-emerald-400 font-medium">${emi.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(2)} className="btn-secondary">Back</button>
              <button type="submit" disabled={loading}
                className="btn-primary flex items-center gap-2 disabled:opacity-50">
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Predicting...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Get ML Prediction
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
