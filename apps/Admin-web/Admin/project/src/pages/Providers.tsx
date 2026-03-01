import React, { useState, useEffect, useCallback } from 'react';
import { Search, Filter, Eye, Shield, ShieldX, Download, X, RefreshCw } from 'lucide-react';
import { fetchProviders as apiFetchProviders, syncProvidersToAdmin, type ProviderRow } from '../api/providers';
import { useAuth } from '../contexts/AuthContext';

const Providers: React.FC = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<ProviderRow | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ type: string; data: ProviderRow } | null>(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const list = await apiFetchProviders();
      setProviders(list);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { message?: string } }; code?: string; message?: string };
      setProviders([]);
      const msg =
        e.response?.status === 404 || e.code === 'ERR_NETWORK'
          ? 'Admin backend not reachable. Start it on port 5001 (backend\\start-admin-backend.bat), then run this app with npm run dev.'
          : e.response?.data?.message || e.message || 'Failed to load providers.';
      setFetchError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  const handleSyncFromApp = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await syncProvidersToAdmin();
      setSyncMessage(result.message);
      await loadProviders();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setSyncMessage(e.response?.data?.message || e.message || 'Sync failed. Is service-pp-backend running on port 5004?');
    } finally {
      setSyncing(false);
    }
  };

  const handleViewProvider = (provider: ProviderRow) => {
    setSelectedProvider(provider);
    setShowModal(true);
  };

  const handleBlockProvider = (provider: ProviderRow) => {
    setConfirmAction({ 
      type: provider.status === 'blocked' ? 'unblock' : 'block', 
      data: provider 
    });
    setShowConfirmModal(true);
  };

  const handleConfirmAction = () => {
    if (confirmAction) {
      setProviders(providers.map(p => 
        p.id === confirmAction.data.id 
          ? { ...p, status: p.status === 'blocked' ? 'approved' : 'blocked' }
          : p
      ));
      setSuccessMessage(`Provider ${confirmAction.data.name} has been ${confirmAction.type}ed successfully!`);
      setShowConfirmModal(false);
      setShowSuccessModal(true);
      setConfirmAction(null);
    }
  };

  const filteredProviders = providers.filter(provider => {
    const matchesFilter = filter === 'all' || provider.status === filter;
    const matchesSearch = provider.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         provider.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         provider.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         provider.serviceType.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'blocked':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Backend error */}
      {fetchError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg">
          <p className="font-medium">Could not load providers</p>
          <p className="text-sm mt-1">{fetchError}</p>
          <p className="text-sm mt-2">Start the admin backend: <code className="bg-amber-100 px-1 rounded">backend\start-admin-backend.bat</code> or <code className="bg-amber-100 px-1 rounded">cd backend\admin-backend\apps\admin-backend && node server.js</code></p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600">Total Providers</p>
          <p className="text-2xl font-bold" style={{ color: '#19034d' }}>{loading ? '…' : providers.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600">Approved</p>
          <p className="text-2xl font-bold text-green-600">{providers.filter(p => p.status === 'approved').length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{providers.filter(p => p.status === 'pending').length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600">Blocked</p>
          <p className="text-2xl font-bold text-red-600">{providers.filter(p => p.status === 'blocked').length}</p>
        </div>
      </div>

      {syncMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-2 rounded-lg text-sm">
          {syncMessage}
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: '#19034d' }}>Service Providers</h1>
          <p className="text-sm text-gray-600 mt-1">Data from Service Provider App</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSyncFromApp}
            disabled={syncing}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg border transition-colors disabled:opacity-50"
            style={{ borderColor: '#19034d', color: '#19034d' }}
          >
            {syncing ? <span>Syncing…</span> : <><RefreshCw className="w-4 h-4" /><span>Sync from app</span></>}
          </button>
          <button className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Download className="w-4 h-4" />
            <span>Export Data</span>
          </button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search providers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-200 focus:border-transparent"
            >
              <option value="all">All Providers</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>
      </div>

      {/* Providers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead style={{ backgroundColor: '#19034d' }}>
              <tr>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Provider</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Service</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Service Type</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Rating</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Jobs</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    Loading providers…
                  </td>
                </tr>
              ) : filteredProviders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    {providers.length === 0 && !fetchError
                      ? 'No providers yet. When someone registers from the Service Provider app (with admin backend running), they will appear here.'
                      : 'No providers match the current filter or search.'}
                  </td>
                </tr>
              ) : (
                filteredProviders.map((provider) => (
                  <tr key={provider.id} className={`hover:bg-gray-50 transition-colors ${user?.role === 'service-provider' && provider.email === user.email ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {provider.name}
                          {user?.role === 'service-provider' && provider.email === user.email && (
                            <span className="ml-2 text-xs font-bold px-2 py-1 bg-blue-100 text-blue-800 rounded">Service Provider</span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500">{provider.email}</div>
                        <div className="text-sm text-gray-500">{provider.phone}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {provider.service}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {provider.serviceType}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(provider.status)}`}>
                        {provider.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {provider.rating > 0 ? `⭐ ${provider.rating}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {provider.jobs}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => handleViewProvider(provider)}
                          className="text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {provider.status === 'approved' ? (
                          <button 
                            onClick={() => handleBlockProvider(provider)}
                            className="text-red-600 hover:text-red-800 transition-colors"
                          >
                            <ShieldX className="w-4 h-4" />
                          </button>
                        ) : provider.status === 'blocked' ? (
                          <button 
                            onClick={() => handleBlockProvider(provider)}
                            className="text-green-600 hover:text-green-800 transition-colors"
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provider Details Modal */}
      {showModal && selectedProvider && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold" style={{ color: '#19034d' }}>Provider Details - {selectedProvider.name}</h3>
                <button 
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Name</p>
                  <p className="font-medium">{selectedProvider.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium">{selectedProvider.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Phone</p>
                  <p className="font-medium">{selectedProvider.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Service</p>
                  <p className="font-medium">{selectedProvider.service}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Service Type</p>
                  <p className="font-medium">{selectedProvider.serviceType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Rating</p>
                  <p className="font-medium">{selectedProvider.rating > 0 ? `⭐ ${selectedProvider.rating}` : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Jobs</p>
                  <p className="font-medium">{selectedProvider.jobs}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    selectedProvider.status === 'approved' ? 'bg-green-100 text-green-800' :
                    selectedProvider.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {selectedProvider.status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirmModal && confirmAction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4" style={{ color: '#19034d' }}>
              {confirmAction.type === 'block' ? 'Block Provider' : 'Unblock Provider'}
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to {confirmAction.type} {confirmAction.data.name}?
            </p>
            <div className="flex justify-end space-x-3">
              <button 
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button 
                onClick={handleConfirmAction}
                className={`px-4 py-2 text-white rounded-lg hover:opacity-90 ${
                  confirmAction.type === 'block' ? 'bg-red-500' : 'bg-green-500'
                }`}
              >
                {confirmAction.type === 'block' ? 'Block' : 'Unblock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 text-center">
            <h3 className="text-lg font-semibold mb-4 text-green-600">Success</h3>
            <p className="text-gray-600 mb-6">{successMessage}</p>
            <button 
              onClick={() => setShowSuccessModal(false)}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              OK
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Providers;