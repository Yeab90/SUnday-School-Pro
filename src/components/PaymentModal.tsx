import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, CheckCircle2, AlertCircle, Loader2, Copy, ExternalLink, Heart, CheckCircle } from 'lucide-react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { db, storage, auth } from '../firebase';
import { useAuth } from './AuthContext';
import { UserProfile } from '../types';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount?: number;
}

export function PaymentModal({ isOpen, onClose, amount }: PaymentModalProps) {
  const { profile } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(amount?.toString() || '');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [childrenProfiles, setChildrenProfiles] = useState<UserProfile[]>([]);

  React.useEffect(() => {
    if (profile?.role === 'student') {
      setSelectedStudentId(profile.uid);
    } else if (profile?.role === 'parent' && profile.children?.length) {
      const fetchChildren = async () => {
        const q = query(collection(db, 'users'), where('uid', 'in', profile.children || []));
        const snap = await getDocs(q);
        setChildrenProfiles(snap.docs.map(d => d.data() as UserProfile));
        if (profile.children?.length === 1) {
          setSelectedStudentId(profile.children[0]);
        }
      };
      fetchChildren();
    }
  }, [profile]);

  const bankDetails = {
    bankName: "Commercial Bank of Ethiopia",
    accountName: "St. Mary Sunday School",
    accountNumber: "1000123456789"
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB");
        return;
      }
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please upload a screenshot of your payment");
      return;
    }
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (!selectedStudentId) {
      setError("Please select a student for this donation");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      // 1. Upload Screenshot to Firebase Storage
      const storageRef = ref(storage, `payments/${auth.currentUser?.uid}/${Date.now()}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(uploadResult.ref);

      // 2. Save Payment Record to Firestore
      const path = 'donations';
      try {
        await addDoc(collection(db, 'donations'), {
          studentId: selectedStudentId,
          amount: parseFloat(paymentAmount),
          status: 'pending',
          date: new Date().toISOString().split('T')[0],
          description: `Donation via bank transfer`,
          screenshotUrl: downloadUrl,
          createdAt: new Date().toISOString()
        });
      } catch (dbErr) {
        handleFirestoreError(dbErr, OperationType.WRITE, path);
      }

      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setFile(null);
        setPreview(null);
        setPaymentAmount('');
      }, 3000);
    } catch (err: any) {
      console.error("Payment upload error:", err);
      setError("Failed to upload payment details. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden relative"
          >
            <button 
              onClick={onClose}
              className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all z-10"
            >
              <X className="w-6 h-6" />
            </button>

            <AnimatePresence>
              {copied && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="absolute top-6 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg flex items-center gap-2 z-50"
                >
                  <CheckCircle className="w-3 h-3" />
                  Copied to clipboard!
                </motion.div>
              )}
            </AnimatePresence>

            <div className="p-8 md:p-10">
              {success ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="w-12 h-12" />
                  </div>
                  <h2 className="text-3xl font-black text-gray-900">Payment Submitted!</h2>
                  <p className="text-gray-500 max-w-xs mx-auto">
                    Your payment screenshot has been uploaded. An administrator will verify it shortly.
                  </p>
                </div>
              ) : (
                <>
                  <header className="mb-8">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 text-pink-600 text-xs font-bold uppercase tracking-wider mb-3">
                      <Heart className="w-3 h-3" />
                      Donation
                    </div>
                    <h2 className="text-3xl font-black text-gray-900 tracking-tight">Bank Transfer Details</h2>
                    <p className="text-gray-500 mt-1">Please transfer the amount to the account below.</p>
                  </header>

                  <div className="bg-gray-50 rounded-3xl p-6 mb-8 space-y-4 border border-gray-100">
                    <div className="flex justify-between items-center group">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Account Name</p>
                        <p className="font-bold text-gray-900">{bankDetails.accountName}</p>
                      </div>
                      <button onClick={() => copyToClipboard(bankDetails.accountName)} className="p-2 text-gray-400 hover:text-blue-600 transition-colors">
                        {copied && bankDetails.accountName === bankDetails.accountName ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="flex justify-between items-center group">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Account Number</p>
                        <p className="text-xl font-black text-blue-600 tracking-tight">{bankDetails.accountNumber}</p>
                      </div>
                      <button onClick={() => copyToClipboard(bankDetails.accountNumber)} className="p-2 text-gray-400 hover:text-blue-600 transition-colors">
                        {copied && bankDetails.accountNumber === bankDetails.accountNumber ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-gray-200/50">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Bank</p>
                        <p className="text-sm font-bold text-gray-700">{bankDetails.bankName}</p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    {profile?.role === 'parent' && childrenProfiles.length > 1 && (
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Select Child</label>
                        <select 
                          value={selectedStudentId}
                          onChange={(e) => setSelectedStudentId(e.target.value)}
                          className="w-full px-5 py-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-500 focus:ring-0 transition-all outline-none font-bold"
                          required
                        >
                          <option value="">Select a child</option>
                          {childrenProfiles.map(child => (
                            <option key={child.uid} value={child.uid}>{child.displayName}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Amount to Pay ($)</label>
                      <input 
                        type="number"
                        step="0.01"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        className="w-full px-5 py-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-500 focus:ring-0 transition-all outline-none font-bold text-lg"
                        placeholder="0.00"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Upload Payment Screenshot</label>
                      <div 
                        className={cn(
                          "relative border-2 border-dashed rounded-3xl p-8 transition-all flex flex-col items-center justify-center gap-3 group cursor-pointer overflow-hidden",
                          preview ? "border-blue-500 bg-blue-50/30" : "border-gray-200 hover:border-blue-400 hover:bg-gray-50"
                        )}
                        onClick={() => document.getElementById('screenshot-upload')?.click()}
                      >
                        {preview ? (
                          <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg">
                            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <p className="text-white font-bold text-sm">Change Screenshot</p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Upload className="w-7 h-7" />
                            </div>
                            <div className="text-center">
                              <p className="font-bold text-gray-900">Click to upload</p>
                              <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 5MB</p>
                            </div>
                          </>
                        )}
                        <input 
                          id="screenshot-upload"
                          type="file" 
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-bold">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={uploading || !file}
                      className={cn(
                        "w-full py-5 rounded-[1.5rem] font-black text-lg transition-all flex items-center justify-center gap-3 shadow-xl",
                        uploading || !file
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-pink-600 text-white hover:bg-pink-700 shadow-pink-200 hover:-translate-y-1"
                      )}
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          Submit Donation
                          <Heart className="w-6 h-6" />
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

const DollarSign = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
);
