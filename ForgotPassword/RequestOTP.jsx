import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForgotPassword } from './ForgotPasswordContext';

export default function RequestOTP() {
  const { email, setEmail } = useForgotPassword();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGenerateOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/api/forgot-password/generate', { email:email });
      
      navigate('/forgot-password/verify');
    } catch (error) {
      console.error(error);
      // We check for the backend's specific error message first, then fallback to a generic one
      alert(error.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleGenerateOTP}>
      <h2>Find Your Account</h2>
      <p>Enter your email address to receive an OTP.</p>
      <input 
        type="email" 
        placeholder="Enter Email" 
        value={email}
        onChange={e => setEmail(e.target.value)} 
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Sending...' : 'Send OTP'}
      </button>
    </form>
  );
}