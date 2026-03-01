import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, HelpCircle, ThumbsUp, Eye, AlertCircle, Loader, Check, X, RefreshCw } from 'lucide-react';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import SuccessModal from '../components/ui/SuccessModal';
import * as faqsApi from '../api/faqs';
import * as submittedQuestionsApi from '../api/submitted-questions';
import type { FAQRow } from '../api/faqs';
import type { SubmittedQuestion } from '../api/submitted-questions';

const FAQs: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'Admin' | 'System' | 'Submitted'>('Admin');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFAQ, setEditingFAQ] = useState<FAQRow | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingFAQ, setDeletingFAQ] = useState<FAQRow | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [newFAQ, setNewFAQ] = useState({ question: '', answer: '', category: '' });
  const [faqs, setFaqs] = useState<FAQRow[]>([
    {
      id: '1',
      question: 'How do I update my service rates?',
      answer: 'Go to Profile → Service Settings → Update your hourly rates for each service category.',
      category: 'Provider',
      helpful: 245,
      views: 1834,
      type: 'Admin',
      status: 'Published',
      lastUpdated: '2024-12-15'
    },
    {
      id: '2',
      question: 'What payment methods are accepted?',
      answer: 'We accept cash payments, bank transfers, and digital wallet payments through the app.',
      category: 'Payment',
      helpful: 189,
      views: 1456,
      type: 'Admin',
      status: 'Published',
      lastUpdated: '2024-12-10'
    },
    {
      id: '3',
      question: 'How do I cancel a booking?',
      answer: 'Go to My Bookings → Select the booking → Cancel Booking. Note: Cancellation fees may apply.',
      category: 'Seeker',
      helpful: 156,
      views: 987,
      type: 'Admin',
      status: 'Published',
      lastUpdated: '2024-12-08'
    },
    {
      id: '4',
      question: 'How to verify my account?',
      answer: 'Upload your CNIC, certificates, and clearance documents in the verification section.',
      category: 'Provider',
      helpful: 298,
      views: 2156,
      type: 'Admin',
      status: 'Published',
      lastUpdated: '2024-12-12'
    },
    {
      id: '5',
      question: 'How can I track my order?',
      answer: '',
      category: 'Shop',
      helpful: 0,
      views: 0,
      type: 'Admin',
      status: 'Published',
      lastUpdated: '2024-12-18'
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submittedQuestions, setSubmittedQuestions] = useState<SubmittedQuestion[]>([]);
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch FAQs on component mount
  useEffect(() => {
    loadFAQs();
    loadSubmittedQuestions();
  }, []);

  // Auto-refresh submitted questions when tab is active
  useEffect(() => {
    if (activeTab === 'Submitted') {
      // Load immediately
      loadSubmittedQuestions();
      
      // Set up polling every 5 seconds
      pollingIntervalRef.current = setInterval(() => {
        loadSubmittedQuestions();
      }, 5000);
    } else {
      // Clear polling when switching away from Submitted tab
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }

    return () => {
      // Cleanup on unmount
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [activeTab]);

  const loadFAQs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await faqsApi.fetchFAQs();
      if (data && data.length > 0) {
        setFaqs(data);
      }
    } catch (err) {
      console.error('Failed to load FAQs from backend:', err);
      // Keep existing mock data if API fails
      setError('Using local data. Backend unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const loadSubmittedQuestions = async () => {
    try {
      const data = await submittedQuestionsApi.fetchSubmittedQuestions();
      setSubmittedQuestions(data);
    } catch (err) {
      console.error('Failed to load submitted questions:', err);
    }
  };

  const refreshSubmittedQuestions = async () => {
    setLoading(true);
    try {
      const data = await submittedQuestionsApi.fetchSubmittedQuestions();
      setSubmittedQuestions(data);
      setSuccessMessage('Questions refreshed successfully!');
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Failed to refresh submitted questions:', err);
      setError('Failed to refresh questions');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFAQ = async () => {
    if (!newFAQ.question || !newFAQ.answer || !newFAQ.category) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      const createdFAQ = await faqsApi.createFAQ({
        question: newFAQ.question,
        answer: newFAQ.answer,
        category: newFAQ.category,
        type: 'Admin',
        status: 'Published',
        helpful: 0,
        views: 0,
      });
      setFaqs([createdFAQ, ...faqs]);
      setNewFAQ({ question: '', answer: '', category: '' });
      setShowAddModal(false);
      setSuccessMessage('FAQ added successfully!');
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Failed to add FAQ:', err);
      // Add to local state even if API fails
      const localFAQ: FAQRow = {
        id: Date.now().toString(),
        question: newFAQ.question,
        answer: newFAQ.answer,
        category: newFAQ.category,
        type: 'Admin',
        status: 'Published',
        helpful: 0,
        views: 0,
      };
      setFaqs([localFAQ, ...faqs]);
      setNewFAQ({ question: '', answer: '', category: '' });
      setShowAddModal(false);
      setSuccessMessage('FAQ added locally (backend unavailable)');
      setShowSuccessModal(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditFAQ = (faq: FAQRow) => {
    setEditingFAQ({ ...faq });
  };

  const handleSaveEdit = async () => {
    if (!editingFAQ) return;

    try {
      setIsSaving(true);
      setError(null);
      const updatedFAQ = await faqsApi.updateFAQ(editingFAQ.id, editingFAQ);
      setFaqs(faqs.map(faq => (faq.id === editingFAQ.id ? updatedFAQ : faq)));
      setEditingFAQ(null);
      setSuccessMessage('FAQ updated successfully!');
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Failed to update FAQ:', err);
      // Update local state even if API fails
      setFaqs(faqs.map(faq =>
        faq.id === editingFAQ.id
          ? { ...editingFAQ, updatedAt: new Date().toISOString() }
          : faq
      ));
      setEditingFAQ(null);
      setSuccessMessage('FAQ updated locally (backend unavailable)');
      setShowSuccessModal(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteFAQ = (faq: FAQRow) => {
    setDeletingFAQ(faq);
    setShowDeleteModal(true);
  };

  const confirmDeleteFAQ = async () => {
    if (!deletingFAQ) return;

    try {
      setIsSaving(true);
      setError(null);
      await faqsApi.deleteFAQ(deletingFAQ.id);
      setFaqs(faqs.filter(faq => faq.id !== deletingFAQ.id));
      setSuccessMessage('FAQ deleted successfully!');
      setShowDeleteModal(false);
      setShowSuccessModal(true);
      setDeletingFAQ(null);
    } catch (err) {
      console.error('Failed to delete FAQ:', err);
      // Delete from local state even if API fails
      setFaqs(faqs.filter(faq => faq.id !== deletingFAQ.id));
      setSuccessMessage('FAQ deleted locally (backend unavailable)');
      setShowDeleteModal(false);
      setShowSuccessModal(true);
      setDeletingFAQ(null);
    } finally {
      setIsSaving(false);
    }
  };

  // Filter System FAQs for the second tab
  const systemFaqs = faqs.filter(faq => faq.type === 'System' || faq.category === 'Seeker' || faq.category === 'Shop' || faq.category === 'Provider');

  if (loading && !faqs.length) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-8 h-8 animate-spin" style={{ color: '#19034d' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-blue-800">{error}</p>
            <button
              onClick={() => {
                setError(null);
                loadFAQs();
              }}
              className="text-xs text-blue-600 hover:text-blue-800 mt-1"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: '#19034d' }}>FAQ Management</h1>
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('Admin')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'Admin'
              ? 'bg-green-500 text-white' : 'border border-gray-300'}`}
          >
            Admin FAQs
          </button>
          <button
            onClick={() => setActiveTab('System')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'System'
              ? 'bg-green-500 text-white' : 'border border-gray-300'}`}
          >
            System Answers
          </button>
          <button
            onClick={() => setActiveTab('Submitted')}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === 'Submitted'
              ? 'bg-green-500 text-white' : 'border border-gray-300'}`}
          >
            Submitted ({submittedQuestions.length})
          </button>
          {activeTab === 'Admin' && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 rounded-lg font-medium bg-green-500 text-white flex items-center space-x-2 hover:bg-green-600"
            >
              <Plus className="w-4 h-4" />
              <span>Add FAQ</span>
            </button>
          )}
        </div>
      </div>

      {/* ===== Admin Tab ===== */}
      {activeTab === 'Admin' && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Total FAQs</p>
              <p className="text-2xl font-bold" style={{ color: '#19034d' }}>{faqs.length}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Total Views</p>
              <p className="text-2xl font-bold text-blue-600">
                {faqs.reduce((acc, faq) => acc + faq.views, 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Helpful Votes</p>
              <p className="text-2xl font-bold text-green-600">
                {faqs.reduce((acc, faq) => acc + faq.helpful, 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Avg Helpful Rate</p>
              <p className="text-2xl font-bold" style={{ color: '#19034d' }}>
                {faqs.length > 0
                  ? Math.round(
                    faqs.reduce((acc, faq) => acc + (faq.views > 0 ? faq.helpful / faq.views : 0), 0) / faqs.length * 100
                  )
                  : 0}%
              </p>
            </div>
          </div>

          {/* FAQs List */}
          <div className="space-y-4">
            {faqs.length === 0 ? (
              <div className="bg-white rounded-lg p-8 text-center">
                <HelpCircle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No FAQs yet. Create your first FAQ!</p>
              </div>
            ) : (
              faqs.map((faq) => (
                <div key={faq.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  {editingFAQ?.id === faq.id ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Question</label>
                        <input
                          type="text"
                          value={editingFAQ.question}
                          onChange={(e) => setEditingFAQ({ ...editingFAQ, question: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Answer</label>
                        <textarea
                          value={editingFAQ.answer}
                          onChange={(e) => setEditingFAQ({ ...editingFAQ, answer: e.target.value })}
                          rows={3}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                        <select
                          value={editingFAQ.category}
                          onChange={(e) => setEditingFAQ({ ...editingFAQ, category: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
                        >
                          <option value="">Select category</option>
                          <option value="Provider">Provider</option>
                          <option value="Seeker">Seeker</option>
                          <option value="Payment">Payment</option>
                          <option value="Shop">Shop</option>
                          <option value="General">General</option>
                        </select>
                      </div>

                      <div className="flex space-x-3">
                        <button
                          onClick={handleSaveEdit}
                          disabled={isSaving}
                          className="px-4 py-2 text-sm text-white rounded-lg hover:opacity-90 disabled:opacity-50"
                          style={{ backgroundColor: '#05f51d' }}
                        >
                          {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>

                        <button
                          onClick={() => setEditingFAQ(null)}
                          className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col lg:flex-row gap-4">
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <HelpCircle className="w-5 h-5" style={{ color: '#19034d' }} />
                            <h3 className="text-sm font-semibold" style={{ color: '#19034d' }}>{faq.question}</h3>
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                              {faq.category}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3 ml-8">{faq.answer}</p>
                        <div className="flex items-center space-x-6 text-xs text-gray-500 ml-8">
                          <span className="flex items-center space-x-1">
                            <Eye className="w-3 h-3" />
                            <span>{faq.views.toLocaleString()} views</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <ThumbsUp className="w-3 h-3" />
                            <span>{faq.helpful} helpful</span>
                          </span>
                          <span>{faq.views ? Math.round((faq.helpful / faq.views) * 100) : 0}% helpful rate</span>
                          <span>Updated: {new Date(faq.updatedAt || faq.createdAt || '').toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="lg:w-32 space-y-2">
                        <button
                          onClick={() => handleEditFAQ(faq)}
                          className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <Edit className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteFAQ(faq)}
                          className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* ===== System Answers Tab ===== */}
      {activeTab === 'System' && (
        <div className="space-y-4">
          {systemFaqs.length === 0 ? (
            <div className="bg-white rounded-lg p-8 text-center">
              <HelpCircle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">No system FAQs available.</p>
            </div>
          ) : (
            systemFaqs.map((faq) => (
              <div key={faq.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <HelpCircle className="w-5 h-5" style={{ color: '#19034d' }} />
                        <h3 className="text-sm font-semibold" style={{ color: '#19034d' }}>{faq.question}</h3>
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                          {faq.category} Query
                        </span>
                      </div>
                    </div>
                    <textarea
                      value={faq.answer}
                      onChange={(e) => {
                        const updated = systemFaqs.map(f =>
                          f.id === faq.id ? { ...f, answer: e.target.value } : f
                        );
                        setFaqs(faqs.map(f => updated.find(u => u.id === f.id) || f));
                      }}
                      rows={3}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200 mb-2"
                      placeholder="Write system answer here..."
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={async () => {
                          try {
                            setIsSaving(true);
                            setError(null);
                            const updatedFAQ = await faqsApi.updateFAQ(faq.id, { answer: faq.answer });
                            setFaqs(faqs.map(f => f.id === faq.id ? updatedFAQ : f));
                            setSuccessMessage('System answer submitted successfully!');
                            setShowSuccessModal(true);
                          } catch (err) {
                            console.error('Failed to submit answer:', err);
                            // Update local state even if API fails
                            setSuccessMessage('System answer saved locally (backend unavailable)');
                            setShowSuccessModal(true);
                          } finally {
                            setIsSaving(false);
                          }
                        }}
                        disabled={isSaving}
                        className="px-4 py-2 text-sm text-white rounded-lg hover:opacity-90 disabled:opacity-50"
                        style={{ backgroundColor: '#05f51d' }}
                      >
                        {isSaving ? 'Submitting...' : 'Submit Answer'}
                      </button>
                      <button
                        onClick={() => handleDeleteFAQ(faq)}
                        className="px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ===== Submitted Questions Tab ===== */}
      {activeTab === 'Submitted' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Submitted Questions</h3>
            <button
              onClick={refreshSubmittedQuestions}
              disabled={loading}
              className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center space-x-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
          {submittedQuestions.length === 0 ? (
            <div className="bg-white rounded-lg p-8 text-center">
              <HelpCircle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">No submitted questions yet.</p>
            </div>
          ) : (
            submittedQuestions.map((question) => (
              <div key={question._id || question.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="mb-3">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-gray-800">{question.subject}</h3>
                      <p className="text-sm text-gray-600 mt-1">{question.question}</p>
                      <p className="text-xs text-gray-500 mt-2">From: {question.email}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      question.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                      question.status === 'Answered' ? 'bg-blue-100 text-blue-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {question.status}
                    </span>
                  </div>
                </div>

                {answeringId === (question._id || question.id) ? (
                  <div className="space-y-2">
                    <textarea
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
                      placeholder="Type your answer here..."
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={async () => {
                          try {
                            setIsSaving(true);
                            const questionId = question._id || question.id;
                            if (!questionId) throw new Error('Question ID is missing');
                            await submittedQuestionsApi.updateSubmittedQuestion(questionId, {
                              answer: answerText,
                              status: 'Answered'
                            });
                            setSubmittedQuestions(submittedQuestions.map(q =>
                              (q._id === questionId || q.id === questionId) 
                                ? { ...q, answer: answerText, status: 'Answered' } 
                                : q
                            ));
                            setAnsweringId(null);
                            setAnswerText('');
                            setSuccessMessage('Answer submitted successfully!');
                            setShowSuccessModal(true);
                          } catch (err) {
                            console.error('Failed to submit answer:', err);
                            setError('Failed to submit answer');
                          } finally {
                            setIsSaving(false);
                          }
                        }}
                        className="px-4 py-2 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center space-x-2"
                        disabled={isSaving || !answerText.trim()}
                      >
                        <Check className="w-4 h-4" />
                        <span>{isSaving ? 'Saving...' : 'Answer & Save'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setAnsweringId(null);
                          setAnswerText('');
                        }}
                        className="px-4 py-2 text-sm bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const questionId = question._id || question.id;
                        setAnsweringId(questionId || null);
                        setAnswerText(question.answer || '');
                      }}
                      className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center space-x-2"
                    >
                      <Edit className="w-4 h-4" />
                      <span>Answer</span>
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          setIsSaving(true);
                          const questionId = question._id || question.id;
                          if (!questionId) throw new Error('Question ID is missing');
                          await submittedQuestionsApi.deleteSubmittedQuestion(questionId);
                          setSubmittedQuestions(submittedQuestions.filter(q => 
                            q._id !== questionId && q.id !== questionId
                          ));
                          setSuccessMessage('Question deleted successfully!');
                          setShowSuccessModal(true);
                        } catch (err) {
                          console.error('Failed to delete question:', err);
                          setError('Failed to delete question');
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center space-x-2"
                      disabled={isSaving}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}

                {question.answer && question.status !== 'Pending' && (
                  <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-xs font-semibold text-green-800 mb-1">Admin Response:</p>
                    <p className="text-sm text-green-700">{question.answer}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Add FAQ Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New FAQ" size="lg">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Question</label>
            <input
              type="text"
              value={newFAQ.question}
              onChange={(e) => setNewFAQ({ ...newFAQ, question: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
              placeholder="Enter the question"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Answer</label>
            <textarea
              value={newFAQ.answer}
              onChange={(e) => setNewFAQ({ ...newFAQ, answer: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
              placeholder="Enter the answer"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
            <select
              value={newFAQ.category}
              onChange={(e) => setNewFAQ({ ...newFAQ, category: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-200"
            >
              <option value="">Select category</option>
              <option value="Provider">Provider</option>
              <option value="Seeker">Seeker</option>
              <option value="Payment">Payment</option>
              <option value="Shop">Shop</option>
              <option value="General">General</option>
            </select>
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleAddFAQ}
              disabled={isSaving}
              className="px-4 py-2 text-sm text-white rounded-lg hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: '#05f51d' }}
            >
              {isSaving ? 'Adding...' : 'Add FAQ'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDeleteFAQ}
        title="Delete FAQ"
        message={`Are you sure you want to delete this FAQ: "${deletingFAQ?.question}"?`}
        type="danger"
        confirmText={isSaving ? 'Deleting...' : 'Delete'}
      />

      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Success"
        message={successMessage}
      />
    </div>
  );
};

export default FAQs;
