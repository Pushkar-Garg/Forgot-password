import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForgotPassword } from './ForgotPasswordContext';

export default function VerifyOTP() {
  const { email } = useForgotPassword();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/api/forgot-password/verify', { email, otp });
      navigate('/forgot-password/reset');
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleVerifyOTP}>
      <h2>Verify Identity</h2>
      <p>We sent an OTP to {email || 'your email'}</p>
      <input 
        type="text" 
        placeholder="Enter 6-digit OTP" 
        value={otp}
        onChange={e => setOtp(e.target.value)} 
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Verifying...' : 'Verify OTP'}
      </button>
    </form>
  );
}
