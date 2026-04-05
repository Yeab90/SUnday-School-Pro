import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, query, where, deleteDoc, doc, orderBy, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { Donation, UserProfile } from '../types';
import { Plus, DollarSign, Trash2, Search, Filter, CreditCard, Heart, Calendar, CheckCircle2, Clock, Eye, ExternalLink, X, Building2, Copy, Check, Mail, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, safeDate } from '../lib/utils';
import { format } from 'date-fns';
import { PaymentModal } from './PaymentModal';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function DonationsPage() {
  const { profile } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [viewScreenshot, setViewScreenshot] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);

  const bankDetails = {
    bankName: "Commercial Bank of Ethiopia",
    accountName: "St. Mary Sunday School",
    accountNumber: "1000123456789"
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [newDonation, setNewDonation] = useState({
    studentId: '',
    amount: 0,
    status: 'paid' as Donation['status'],
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!profile) return;
      setLoading(true);
      try {
        let studentsQuery;
        if (profile.role === 'admin' || profile.role === 'teacher') {
          studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
        } else if (profile.role === 'parent') {
          const childrenIds = profile.children || [];
          if (childrenIds.length > 0) {
            studentsQuery = query(collection(db, 'users'), where('uid', 'in', childrenIds));
          } else {
            setStudents([]);
          }
        } else {
          studentsQuery = query(collection(db, 'users'), where('uid', '==', profile.uid));
        }

        if (studentsQuery) {
          try {
            const studentsSnap = await getDocs(studentsQuery);
            setStudents(studentsSnap.docs.map(doc => doc.data() as UserProfile));
          } catch (err) {
            console.error("Error fetching students:", err);
          }
        }

        let donationsQuery = query(collection(db, 'donations'), orderBy('date', 'desc'));
        if (profile.role === 'student' || profile.role === 'parent') {
          const targetIds = profile.role === 'parent' ? (profile.children || []) : [profile.uid];
          if (targetIds.length > 0) {
            donationsQuery = query(collection(db, 'donations'), where('studentId', 'in', targetIds), orderBy('date', 'desc'));
          } else {
            setDonations([]);
            setLoading(false);
            return;
          }
        }
        const donationsSnap = await getDocs(donationsQuery);
        setDonations(donationsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Donation)));
      } catch (err: any) {
        console.error("Error fetching donations:", err);
        if (err.code === 'permission-denied') {
          console.warn("Permission denied while fetching donations. Check security rules.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profile]);

  const handleAddDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    const path = 'donations';
    try {
      const docRef = await addDoc(collection(db, 'donations'), newDonation);
      setDonations(prev => [{ id: docRef.id, ...newDonation } as Donation, ...prev]);
      setShowAddModal(false);
      setNewDonation({ studentId: '', amount: 0, status: 'paid', description: '', date: new Date().toISOString().split('T')[0] });
      setNotification({ type: 'success', message: 'Donation record saved successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to save donation record.' });
    }
  };

  const handleApproveDonation = async (id: string) => {
    const path = `donations/${id}`;
    try {
      await updateDoc(doc(db, 'donations', id), { status: 'paid' });
      setDonations(prev => prev.map(d => d.id === id ? { ...d, status: 'paid' } : d));
      setNotification({ type: 'success', message: 'Donation approved successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
      setNotification({ type: 'error', message: 'Failed to approve donation.' });
    }
  };

  const handleDeleteDonation = async (id: string) => {
    const path = `donations/${id}`;
    try {
      await deleteDoc(doc(db, 'donations', id));
      setDonations(prev => prev.filter(d => d.id !== id));
      setNotification({ type: 'success', message: 'Record deleted successfully!' });
      setDeleteConfirm(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
      setNotification({ type: 'error', message: 'Failed to delete record.' });
    }
  };

  const filteredDonations = donations.filter(d => {
    const matchesSearch = students.find(s => s.uid === d.studentId)?.displayName.toLowerCase().includes(searchTerm.toLowerCase()) || d.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const totalDonated = donations.filter(d => d.status === 'paid').reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Donations</h1>
          <p className="text-gray-500 mt-1 text-sm md:text-base">Support our Sunday School through your generous contributions.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <AnimatePresence>
            {notification && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold shadow-lg flex items-center gap-2",
                  notification.type === 'success' ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                )}
              >
                {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <X className="w-4 h-4" />}
                {notification.message}
              </motion.div>
            )}
          </AnimatePresence>
          {profile?.role === 'admin' ? (
            <button 
              onClick={() => setShowAddModal(true)}
              className="flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              <Plus className="w-5 h-5" />
              Record Donation
            </button>
          ) : (
            <button 
              onClick={() => setShowPaymentModal(true)}
              className="flex items-center justify-center gap-2 bg-pink-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-pink-700 transition-all shadow-lg shadow-pink-200"
            >
              <Heart className="w-5 h-5" />
              Make a Donation
            </button>
          )}
        </div>
      </header>

      {/* Bank Details Card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl shadow-blue-200 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Building2 className="w-32 h-32" />
        </div>
        <div className="relative z-10">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Building2 className="w-6 h-6" />
            Bank Transfer Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Bank Name</p>
              <p className="text-lg font-bold">{bankDetails.bankName}</p>
            </div>
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Account Name</p>
              <p className="text-lg font-bold">{bankDetails.accountName}</p>
            </div>
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Account Number</p>
              <div className="flex items-center gap-2">
                <p className="text-lg font-bold tracking-wider">{bankDetails.accountNumber}</p>
                <button 
                  onClick={() => copyToClipboard(bankDetails.accountNumber)}
                  className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-green-300" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
          <div className="mt-8 p-4 bg-white/10 rounded-2xl border border-white/10">
            <p className="text-sm text-blue-50">
              Please include your name or student ID in the transfer description and upload the screenshot of the transaction.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-green-600">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Donated</p>
            <p className="text-2xl font-black text-gray-900">${totalDonated.toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pending Verification</p>
            <p className="text-2xl font-black text-gray-900">
              ${donations.filter(d => d.status === 'pending').reduce((sum, d) => sum + d.amount, 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Search by student or description..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
        />
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Donor</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Amount</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Date</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredDonations.map((donation) => (
              <tr key={donation.id} className="hover:bg-gray-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 font-bold text-xs">
                      {students.find(s => s.uid === donation.studentId)?.displayName[0] || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{students.find(s => s.uid === donation.studentId)?.displayName || 'Unknown'}</p>
                      <p className="text-[10px] text-gray-400 truncate max-w-[150px]">{donation.description}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 font-bold text-gray-900">${donation.amount}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{format(safeDate(donation.date), 'MMM dd, yyyy')}</td>
                <td className="px-6 py-4">
                  <div className={cn(
                    "flex items-center gap-1.5 text-xs font-bold",
                    donation.status === 'paid' ? "text-green-600" : "text-amber-500"
                  )}>
                    {donation.status === 'paid' ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                    {donation.status}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {donation.screenshotUrl && (
                      <button 
                        onClick={() => setViewScreenshot(donation.screenshotUrl!)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        title="View Screenshot"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    {profile?.role === 'admin' && (
                      <>
                        {donation.status === 'pending' && (
                          <button 
                            onClick={() => handleApproveDonation(donation.id)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-all"
                            title="Approve Donation"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        <a 
                          href={`mailto:${students.find(s => s.uid === donation.studentId)?.email}?subject=Regarding your donation`}
                          className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                          title="Contact Donor"
                        >
                          <Mail className="w-4 h-4" />
                        </a>
                        <button 
                          onClick={() => setDeleteConfirm(donation.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredDonations.length === 0 && (
          <div className="text-center py-20">
            <Heart className="w-12 h-12 text-gray-100 mx-auto mb-4" />
            <p className="text-gray-400">No donation records found.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Record Donation</h2>
                <form onSubmit={handleAddDonation} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Donor (Student)</label>
                    <select 
                      required
                      value={newDonation.studentId}
                      onChange={e => setNewDonation({...newDonation, studentId: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="">Select a student</option>
                      {students.map(s => <option key={s.uid} value={s.uid}>{s.displayName}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Amount ($)</label>
                      <input 
                        required
                        type="number"
                        value={isNaN(newDonation.amount) ? '' : newDonation.amount}
                        onChange={e => {
                          const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                          setNewDonation({...newDonation, amount: isNaN(val) ? 0 : val});
                        }}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Date</label>
                      <input 
                        required
                        type="date"
                        value={newDonation.date}
                        onChange={e => setNewDonation({...newDonation, date: e.target.value})}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Status</label>
                    <select 
                      value={newDonation.status}
                      onChange={e => setNewDonation({...newDonation, status: e.target.value as Donation['status']})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                    <input 
                      type="text"
                      value={newDonation.description}
                      onChange={e => setNewDonation({...newDonation, description: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="e.g. Monthly donation"
                    />
                  </div>
                  <div className="flex gap-3 mt-8">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-all">Cancel</button>
                    <button type="submit" className="flex-1 py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">Save Record</button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}

        {deleteConfirm && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden p-8"
            >
              <div className="flex items-center gap-4 text-red-600 mb-6">
                <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold">Confirm Deletion</h3>
              </div>
              <p className="text-gray-500 mb-8">
                Are you sure you want to delete this donation record? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteDonation(deleteConfirm)}
                  className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                >
                  Delete Now
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {viewScreenshot && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative max-w-4xl w-full"
            >
              <button 
                onClick={() => setViewScreenshot(null)}
                className="absolute -top-12 right-0 text-white hover:text-gray-300 flex items-center gap-2 font-bold"
              >
                Close
                <X className="w-6 h-6" />
              </button>
              <img 
                src={viewScreenshot} 
                alt="Payment Screenshot" 
                className="w-full h-auto rounded-3xl shadow-2xl border-4 border-white/10"
                referrerPolicy="no-referrer"
              />
              <div className="mt-6 flex justify-center">
                <a 
                  href={viewScreenshot} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-white text-gray-900 px-6 py-3 rounded-2xl font-bold hover:bg-gray-100 transition-all"
                >
                  Open in New Tab
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <PaymentModal 
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
      />
    </div>
  );
}
