import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForgotPassword } from './ForgotPasswordContext';

export default function ResetPassword() {
  const { email, setEmail } = useForgotPassword();
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/api/forgot-password/reset', { email, newPassword });
      
      alert('Password reset successfully!');
      setEmail(''); // Clear the context
      navigate('/login');
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleResetPassword}>
      <h2>Create New Password</h2>
      <input 
        type="password" 
        placeholder="Enter New Password" 
        value={newPassword}
        onChange={e => setNewPassword(e.target.value)} 
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}