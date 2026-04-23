import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { ForgotPasswordProvider } from './ForgotPasswordContext';
import RequestOTP from './RequestOTP';
import VerifyOTP from './VerifyOTP';
import ResetPassword from './ResetPassword';
import Login from '../Login'; // Assuming you have a standard Login component
import Login from '../Register'; // Assuming you have a standard Login component

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Group the Forgot Password routes and wrap them in the Provider */}
        <Route path="/forgot-password/*" element={
          <ForgotPasswordProvider>
            <Routes>
              <Route path="request" element={<RequestOTP />} />
              <Route path="verify" element={<VerifyOTP />} />
              <Route path="reset" element={<ResetPassword />} />
            </Routes>
          </ForgotPasswordProvider>
        } />
      </Routes>
    </BrowserRouter>
  );
}