import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Eye, Check, X, FileText, Image, ZoomIn, Download } from 'lucide-react';

const Verification: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'providers' | 'shops'>('providers');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEntity, setSelectedEntity] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<{ type: string; url: string } | null>(null);

  // Providers - fetched from API
  
  // OTP verification state
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [selectedProviderForOTP, setSelectedProviderForOTP] = useState<any>(null);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [pendingProviders, setPendingProviders] = useState<any[]>([]);

  // Fetch provider data on mount
  useEffect(() => {
    const fetchProviders = async () => {
      try {
        const response = await axios.get('http://localhost:5001/api/admin/registrations');
        const providers = response.data || [];
        
        // Log first provider data for debugging
        if (providers.length > 0) {
          console.log('First provider data:', {
            name: providers[0].name,
            email: providers[0].email,
            cnicFront: providers[0].cnicFront ? `${providers[0].cnicFront.substring(0, 50)}...` : 'EMPTY',
            cnicBack: providers[0].cnicBack ? `${providers[0].cnicBack.substring(0, 50)}...` : 'EMPTY',
            criminalClearance: providers[0].criminalClearance ? `${providers[0].criminalClearance.substring(0, 50)}...` : 'EMPTY'
          });
        }

        // Transform API data to match component format
        const transformedProviders = providers
          .filter((p: any) => p.status === 'pending')
          .map((p: any) => {
            // Helper function to convert stored data to image URL
            const toImageUrl = (imageData: string, defaultMime: string = 'image/jpeg', fieldName: string = '') => {
              if (!imageData || imageData.length === 0) {
                console.log(`[${fieldName}] Image data is empty`);
                return '';
              }

              console.log(`[${fieldName}] Image length: ${imageData.length}, starts with:`, imageData.substring(0, 50));

              // If it's already a data URL, return as-is
              if (imageData.startsWith('data:')) {
                console.log(`[${fieldName}] Already a data URL`);
                return imageData;
              }

              // If it's a file path (from uploads), convert to URL
              if (imageData.includes('uploads') || !imageData.startsWith('http')) {
                // Remove backslashes and ensure forward slashes
                const cleanPath = imageData.replace(/\\/g, '/');
                console.log(`[${fieldName}] File path detected, converting to URL`);
                return `http://localhost:5001/${cleanPath}`;
              }

              // If it's already a URL, return as-is
              if (imageData.startsWith('http')) {
                console.log(`[${fieldName}] Already a URL`);
                return imageData;
              }

              // Otherwise assume it's raw base64, add data URL prefix
              console.log(`[${fieldName}] Assuming raw base64, adding prefix`);
            };

            return {
              id: p._id,
              name: p.name,
              email: p.email,
              phone: p.contactNumber || 'N/A',
              service: p.service || 'Not Set',
              submittedDate: new Date(p.createdAt || Date.now()).toISOString().split('T')[0],
              documents: {
                cnic: {
                  front: !!p.cnicFront && p.cnicFront.length > 10,
                  back: !!p.cnicBack && p.cnicBack.length > 10
                },
                certificate: !!p.criminalClearance && p.criminalClearance.length > 10,
                clearance: !!p.criminalClearance && p.criminalClearance.length > 10
              },
              documentUrls: {
                cnicFront: toImageUrl(p.cnicFront, 'image/jpeg', 'cnicFront'),
                cnicBack: toImageUrl(p.cnicBack, 'image/jpeg', 'cnicBack'),
                criminalClearance: toImageUrl(p.criminalClearance, 'application/pdf', 'criminalClearance')
              },
              experience: '0 years',
              location: 'Not Specified'
            };
          });

        if (transformedProviders.length > 0) {
          setPendingProviders(transformedProviders);
        }
      } catch (error) {
        console.error('Error fetching providers:', error);
        // Fallback to empty array or mock data
      }
    };

    fetchProviders();
  }, []);

  // Empty by default, shops functionality removed
  const [pendingShops, setPendingShops] = useState([]);

  // Handlers
  const handleView = (entity: any) => {
    setSelectedEntity(entity);
    setShowModal(true);
  };

  const handleApprove = async (entity: any) => {
    try {
      console.log('🔵 handleApprove called with entity:', {
        id: entity.id,
        email: entity.email,
        name: entity.name,
        entityKeys: Object.keys(entity)
      });
      
      setOtpError('');
      setOtpValue('');
      setOtpSent(false);
      setOtpLoading(true);
      setSelectedProviderForOTP(entity);

      // Send OTP to provider's email
      const payload = {
        providerId: entity.id,
        email: entity.email
      };
      console.log('📤 Sending OTP request with payload:', payload);
      
      const response = await axios.post('http://localhost:5001/api/admin/send-approval-otp', payload);

      if (response.data.success) {
        setOtpSent(true);
        setShowOTPModal(true);
        console.log('✅ OTP sent successfully to:', entity.email);
      } else {
        console.error('❌ OTP request rejected by server:', response.data);
        setOtpError(response.data.message || 'Failed to send OTP');
      }
    } catch (error: any) {
      console.error('❌ Error sending OTP:', error);
      console.error('   Status:', error.response?.status);
      console.error('   Data:', error.response?.data);
      console.error('   Message:', error.message);
      setOtpError(error.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleReject = (entityId: any) => {
    if (activeTab === 'providers') {
      setPendingProviders(pendingProviders.filter(p => p.id !== entityId));
    } else {
      setPendingShops(pendingShops.filter(s => s.id !== entityId));
    }
    alert('Rejected!');
    setShowModal(false);
  };

    const handleVerifyOTP = async () => {
      try {
        if (!otpValue || otpValue.length !== 6) {
          setOtpError('Please enter a valid 6-digit OTP');
          return;
        }

        setOtpLoading(true);
        setOtpError('');

        // Verify OTP
        const response = await axios.post('http://localhost:5001/api/admin/verify-approval-otp', {
          providerId: selectedProviderForOTP.id,
          otp: otpValue
        });

        if (response.data.success) {
          // OTP verified, provider is approved
          console.log('OTP verified successfully');
          setShowOTPModal(false);
          
          // Remove from pending list
          if (activeTab === 'providers') {
            setPendingProviders(pendingProviders.filter(p => p.id !== selectedProviderForOTP.id));
          } else {
            setPendingShops(pendingShops.filter(s => s.id !== selectedProviderForOTP.id));
          }
          
          // Close main modal if it was open
          setShowModal(false);
          
          alert(`Provider ${selectedProviderForOTP.name} approved successfully!`);
          
          // Reset OTP state
          setOtpValue('');
          setOtpSent(false);
          setSelectedProviderForOTP(null);
        } else {
          setOtpError(response.data.message || 'Failed to verify OTP');
        }
      } catch (error: any) {
        console.error('Error verifying OTP:', error);
        setOtpError(error.response?.data?.message || 'Invalid OTP. Please try again.');
      } finally {
        setOtpLoading(false);
      }
    };

  const downloadDocument = async (docType: string, url: string) => {
    try {
      // If it's a data URL, convert to blob
      if (url.startsWith('data:')) {
        const arr = url.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
        const bstr = atob(arr[1]);
        const n = bstr.length;
        const u8arr = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          u8arr[i] = bstr.charCodeAt(i);
        }
        const blob = new Blob([u8arr], { type: mime });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${docType}-${new Date().getTime()}.${mime.split('/')[1] || 'jpg'}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
      } else if (url.startsWith('http')) {
        // For HTTP URLs, attempt direct download
        const link = document.createElement('a');
        link.href = url;
        link.download = `${docType}-${new Date().getTime()}`;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download document');
    }
  };

  const DocumentStatus = ({ available }: { available: boolean }) => (
    <div className={`flex items-center space-x-1 ${available ? 'text-green-600' : 'text-red-600'}`}>
      {available ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
      <span className="text-xs">{available ? 'Available' : 'Missing'}</span>
    </div>
  );

  // Filtering
  const filteredEntities =
    activeTab === 'providers'
      ? pendingProviders.filter(e =>
          e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.service.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : pendingShops.filter(e =>
          e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.service.toLowerCase().includes(searchTerm.toLowerCase())
        );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" style={{ color: '#19034d' }}>
          Verification Center
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 bg-white border border-gray-200 rounded-lg p-2">
        <button
          onClick={() => setActiveTab('providers')}
          className={`px-4 py-2 rounded-lg font-medium ${
            activeTab === 'providers'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Providers ({pendingProviders.length})
        </button>
        <button
          onClick={() => setActiveTab('shops')}
          className={`px-4 py-2 rounded-lg font-medium ${
            activeTab === 'shops'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Shops ({pendingShops.length})
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={`Search pending ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200 focus:border-transparent"
          />
        </div>
      </div>

      {/* List */}
      <div className="space-y-6">
        {filteredEntities.map((entity) => (
          <div key={entity.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Info */}
              <div className="flex-1">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold" style={{ color: '#19034d' }}>{entity.name}</h3>
                    <p className="text-gray-600">{entity.email}</p>
                    <p className="text-gray-600">{entity.phone}</p>
                    <div className="flex items-center space-x-4 mt-2">
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                        {entity.service}
                      </span>
                      <span className="text-sm text-gray-500">{entity.experience} experience</span>
                      <span className="text-sm text-gray-500">?? {entity.location}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Submitted</p>
                    <p className="text-sm font-medium">{new Date(entity.submittedDate).toLocaleDateString()}</p>
                  </div>
                </div>

                {/* Documents */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">Document Verification</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { type: 'cnic-front', label: 'CNIC Front', available: entity.documents.cnic.front, url: entity.documentUrls?.cnicFront },
                      { type: 'cnic-back', label: 'CNIC Back', available: entity.documents.cnic.back, url: entity.documentUrls?.cnicBack },
                      { type: 'criminal-clearance', label: 'Criminal Clearance', available: entity.documents.clearance, url: entity.documentUrls?.criminalClearance }
                    ].map((doc) => (
                      <div key={doc.type} className="flex items-center justify-between">
                        <span className="text-sm">{doc.label}</span>
                        <DocumentStatus available={doc.available} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="lg:w-64 space-y-3">
                <button
                  onClick={() => handleView(entity)}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Documents</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                     onClick={() => handleApprove(entity)}
                    className="flex items-center justify-center space-x-2 px-4 py-3 text-white rounded-lg hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: '#05f51d' }}
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleReject(entity.id)}
                    className="flex items-center justify-center space-x-2 px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
                <textarea
                  placeholder="Add verification notes or rejection reason..."
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-200 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredEntities.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No {activeTab} found matching your search criteria.</p>
        </div>
      )}

      {/* Full Modal View (All Docs) */}
      {showModal && selectedEntity && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-xl font-semibold" style={{ color: '#19034d' }}>
                Verification Details - {selectedEntity.name}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Info */}
              <div className="grid grid-cols-3 gap-4">
                <div><p className="text-sm text-gray-600">Name</p><p className="font-medium">{selectedEntity.name}</p></div>
                <div><p className="text-sm text-gray-600">Email</p><p className="font-medium">{selectedEntity.email}</p></div>
                <div><p className="text-sm text-gray-600">Phone</p><p className="font-medium">{selectedEntity.phone}</p></div>
                <div><p className="text-sm text-gray-600">Service</p><p className="font-medium">{selectedEntity.service}</p></div>
                <div><p className="text-sm text-gray-600">Experience</p><p className="font-medium">{selectedEntity.experience}</p></div>
                <div><p className="text-sm text-gray-600">Location</p><p className="font-medium">{selectedEntity.location}</p></div>
              </div>

              {/* Docs Grid */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4">Documents</h4>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { type: 'cnic-front', label: 'CNIC Front', available: selectedEntity.documents.cnic.front, url: selectedEntity.documentUrls?.cnicFront },
                    { type: 'cnic-back', label: 'CNIC Back', available: selectedEntity.documents.cnic.back, url: selectedEntity.documentUrls?.cnicBack },
                    { type: 'criminal-clearance', label: 'Criminal Clearance', available: selectedEntity.documents.clearance, url: selectedEntity.documentUrls?.criminalClearance }
                  ].map((doc) => (
                    <div key={doc.type} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium">{doc.label}</p>
                        {doc.available && doc.url && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => downloadDocument(doc.type, doc.url)}
                              className="text-green-600 hover:text-green-800"
                              title="Download document"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                console.log('ZoomIn button clicked');
                                downloadDocument(doc.type, doc.url);
                              }}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <ZoomIn className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div
                        className={`w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors ${
                          !doc.available || !doc.url ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        onClick={() => {
                          console.log('Image container clicked:', { type: doc.type, available: doc.available, urlExists: !!doc.url });
                          if (doc.available && doc.url) {
                            downloadDocument(doc.type, doc.url);
                          }
                        }}
                      >
                        {doc.available && doc.url ? (
                          <img src={doc.url} alt={doc.label} className="w-full h-full object-cover rounded" loading="lazy" style={{ pointerEvents: 'none' }} onError={(e) => {
                            console.error(`Failed to load image from ${doc.url}`);
                            // If URL is from admin backend (5001), try service-provider backend (5000)
                            if (doc.url && doc.url.includes('localhost:5001')) {
                              const fallbackUrl = doc.url.replace('localhost:5001', 'localhost:5000');
                              console.log(`Retrying from service-provider: ${fallbackUrl}`);
                              (e.target as any).src = fallbackUrl;
                            } else {
                              (e.target as any).style.display = 'none';
                            }
                          }} />
                        ) : (
                          <span className="text-red-600 text-sm">Missing</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleReject(selectedEntity.id)}
                  className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  Reject
                </button>
                <button
                   onClick={() => handleApprove(selectedEntity)}
                    className="px-6 py-2 text-white rounded-lg hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: '#05f51d' }}
                    disabled={otpLoading}
                >
                  Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {viewingDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-xl font-semibold" style={{ color: '#19034d' }}>
                {viewingDocument.type.replace('-', ' ').toUpperCase()}
              </h3>
              <div className="flex gap-2">
                <button 
                  onClick={() => downloadDocument(viewingDocument.type, viewingDocument.url)}
                  className="text-blue-600 hover:text-blue-800 flex items-center gap-2 px-3 py-2 border border-blue-200 rounded-lg hover:bg-blue-50 transition"
                  title="Download document"
                >
                  <Download className="w-5 h-5" />
                  <span className="text-sm">Download</span>
                </button>
                <button onClick={() => {setViewingDocument(null);  setShowModal(true);}} className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {viewingDocument.url ? (
                <div className="w-full bg-gray-50 rounded-lg overflow-auto">
                  {viewingDocument.url.startsWith('data:image') ? (
                    <img src={viewingDocument.url} alt={viewingDocument.type} className="w-full max-h-[70vh] object-contain" onError={(e) => { if (viewingDocument.url?.includes('localhost:5001')) (e.target as any).src = viewingDocument.url.replace('localhost:5001', 'localhost:5000'); }} />
                  ) : viewingDocument.url.startsWith('data:application/pdf') ? (
                    <iframe src={viewingDocument.url} className="w-full h-[70vh]" title={viewingDocument.type} />
                  ) : (
                    <img src={viewingDocument.url} alt={viewingDocument.type} className="w-full max-h-[70vh] object-contain" onError={(e) => { if (viewingDocument.url?.includes('localhost:5001')) (e.target as any).src = viewingDocument.url.replace('localhost:5001', 'localhost:5000'); }} />
                  )}
                </div>
              ) : (
                <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No Document Available</p>
                    <p className="text-sm text-gray-500">({viewingDocument.type})</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OTP Verification Modal */}
      {showOTPModal && selectedProviderForOTP && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-xl font-semibold" style={{ color: '#19034d' }}>
                Verify OTP
              </h3>
              <button onClick={() => { setShowOTPModal(false); setOtpValue(''); setOtpError(''); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                An OTP has been sent to <strong>{selectedProviderForOTP.email}</strong>
              </p>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter 6-digit OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpValue}
                  onChange={(e) => {
                    setOtpValue(e.target.value);
                    setOtpError('');
                  }}
                  placeholder="000000"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-center text-lg tracking-widest"
                />
              </div>

              {otpError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  {otpError}
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowOTPModal(false);
                    setOtpValue('');
                    setOtpError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  disabled={otpLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleVerifyOTP}
                  className="flex-1 px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#05f51d' }}
                  disabled={otpLoading || otpValue.length !== 6}
                >
                  {otpLoading ? 'Verifying...' : 'Verify OTP'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Verification;
