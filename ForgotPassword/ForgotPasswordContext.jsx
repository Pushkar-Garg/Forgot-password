import { createContext, useState, useContext } from 'react';

const ForgotPasswordContext = createContext();

export const useForgotPassword = () => useContext(ForgotPasswordContext);

export const ForgotPasswordProvider = ({ children }) => {
  const [email, setEmail] = useState('');

  return (
    <ForgotPasswordContext.Provider value={{ email, setEmail }}>
      {children}
    </ForgotPasswordContext.Provider>
  );
};