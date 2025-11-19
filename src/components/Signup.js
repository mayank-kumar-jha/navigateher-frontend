import React, { useState } from 'react';
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8080';

function Signup() {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', userType: 'rider', phone: '', age: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setIsLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Signup failed');

      setSuccess('Account created! Please log in.');
      setFormData({ name: '', email: '', password: '', userType: 'rider', phone: '', age: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && <p className="text-red-500 text-sm text-center">{error}</p>}
      {success && <p className="text-green-600 text-sm text-center">{success}</p>}
      
      <div>
        <label className="block text-xs font-bold text-gray-600 uppercase">I am a</label>
        <select name="userType" value={formData.userType} onChange={handleChange} className="w-full p-2 border rounded">
          <option value="rider">Rider</option>
          <option value="driver">Driver</option>
        </select>
      </div>

      <input name="name" type="text" placeholder="Full Name" value={formData.name} onChange={handleChange} required className="w-full p-2 border rounded" />
      <input name="email" type="email" placeholder="Email" value={formData.email} onChange={handleChange} required className="w-full p-2 border rounded" />
      <input name="password" type="password" placeholder="Password (min 6 chars)" value={formData.password} onChange={handleChange} required minLength="6" className="w-full p-2 border rounded" />
      <input name="phone" type="tel" placeholder="Phone Number" value={formData.phone} onChange={handleChange} required className="w-full p-2 border rounded" />
      
      {/* Driver Specific Fields Mock */}
      {formData.userType === 'driver' && (
          <div className="p-2 bg-gray-50 border rounded text-sm text-gray-500">
              <p>📸 Driver License & Aadhaar upload will be required after login.</p>
          </div>
      )}

      <button type="submit" disabled={isLoading} className="w-full bg-brand-pink text-white py-2 rounded hover:bg-pink-700 disabled:opacity-50">
        {isLoading ? 'Creating Account...' : 'Sign Up'}
      </button>
    </form>
  );
}

export default Signup;