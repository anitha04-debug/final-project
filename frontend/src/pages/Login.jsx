import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { Eye } from "lucide-react"

export default function Login(){

  const [email,setEmail] = useState("")
  const [password,setPassword] = useState("")
  const navigate = useNavigate()

 const handleLogin = async () => {
  console.log("Login clicked");

  try {
    const res = await fetch("http://localhost:5002/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    console.log("Backend response:", data);

    // ✅ FIX HERE
    if (data.success || data.message === "Login successful") {
      alert("Login success");
      navigate("/dashboard");
    } else {
      alert(data.message || "Invalid login");
    }

  } catch (error) {
    console.log("Error:", error);
    alert("Server error / Backend not running");
  }
};

  return(

    <div className="flex items-center justify-center min-h-screen bg-gray-950">

      <div className="w-full max-w-md p-8 rounded-2xl bg-gray-900 border border-gray-800 shadow-xl">

        <div className="flex flex-col items-center mb-6">

          <div className="w-12 h-12 flex items-center justify-center rounded-xl
                          bg-gradient-to-br from-blue-600 to-cyan-500 mb-3">

            <Eye className="text-white"/>

          </div>

          <h2 className="text-xl font-bold text-white">
            Loan Approval Login
          </h2>

          <p className="text-gray-400 text-sm">
            Loan appoval prediction sysytem
          </p>

        </div>

        <input
        type="email"
        placeholder="Email"
        onChange={(e)=>setEmail(e.target.value)}
        className="w-full mb-4 p-3 rounded-lg bg-gray-800 border border-gray-700 text-white"
        />

        <input
        type="password"
        placeholder="Password"
        onChange={(e)=>setPassword(e.target.value)}
        className="w-full mb-4 p-3 rounded-lg bg-gray-800 border border-gray-700 text-white"
        />

        <button
        onClick={handleLogin}
        className="w-full p-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium"
        >
        Login
        </button>

        <p className="text-center text-gray-400 text-sm mt-4">

          Don't have an account?

          <Link to="/signup" className="text-blue-400 ml-1">
            Signup
          </Link>

        </p>

      </div>

    </div>
  )
}