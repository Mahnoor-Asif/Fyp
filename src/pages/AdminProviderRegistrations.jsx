import React, { useEffect, useState } from 'react';
import axios from 'axios';

const AdminProviderRegistrations = () => {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Replace with your actual API endpoint
    axios.get('/api/providers/registrations')
      .then(response => {
        setProviders(response.data);
        setLoading(false);
      })
      .catch(error => {
        // Handle error appropriately
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Provider Registrations</h2>
      <table>
        <thead>
          <tr>
            <th>Provider Name</th>
            <th>Email</th>
            <th>Status</th>
            <th>Registered At</th>
          </tr>
        </thead>
        <tbody>
          {providers.map(provider => (
            <tr key={provider.id}>
              <td>{provider.name}</td>
              <td>{provider.email}</td>
              <td>{provider.status}</td>
              <td>{new Date(provider.registeredAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AdminProviderRegistrations;
