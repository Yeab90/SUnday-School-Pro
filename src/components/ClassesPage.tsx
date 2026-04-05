import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { SundayClass, UserProfile } from '../types';
import { Plus, GraduationCap, Users, Trash2, Edit2, UserPlus, Search, MoreVertical, CheckCircle2, X, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function ClassesPage() {
  const { profile } = useAuth();
  const [classes, setClasses] = useState<SundayClass[]>([]);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [newClass, setNewClass] = useState({
    name: '',
    ageGroup: '',
    teacherId: '',
    description: ''
  });
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const classesSnap = await getDocs(collection(db, 'classes'));
        setClasses(classesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SundayClass)));

        const teachersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'teacher')));
        setTeachers(teachersSnap.docs.map(doc => doc.data() as UserProfile));
      } catch (err) {
        console.error("Error fetching classes:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const path = 'classes';
    try {
      const docRef = await addDoc(collection(db, 'classes'), {
        ...newClass,
        createdAt: serverTimestamp()
      });
      setClasses(prev => [{ id: docRef.id, ...newClass } as SundayClass, ...prev]);
      setShowAddModal(false);
      setNewClass({ name: '', ageGroup: '', teacherId: '', description: '' });
      setNotification({ type: 'success', message: 'Class created successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to create class.' });
    }
  };

  const handleDeleteClass = async (id: string) => {
    const path = `classes/${id}`;
    try {
      await deleteDoc(doc(db, 'classes', id));
      setClasses(prev => prev.filter(c => c.id !== id));
      setNotification({ type: 'success', message: 'Class deleted successfully!' });
      setDeleteConfirm(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
      setNotification({ type: 'error', message: 'Failed to delete class.' });
    }
  };

  if (profile?.role !== 'admin') {
    return <div className="p-8 text-center text-gray-500">Access Denied. Only admins can manage classes.</div>;
  }

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Classes</h1>
          <p className="text-gray-500 mt-1">Manage Sunday School classes and assignments.</p>
        </div>
        <div className="flex items-center gap-3">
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
                {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
                {notification.message}
              </motion.div>
            )}
          </AnimatePresence>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
          >
            <Plus className="w-5 h-5" />
            Create Class
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((c) => (
          <motion.div 
            layout
            key={c.id}
            className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden group hover:shadow-md transition-all"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="flex gap-1">
                  <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setDeleteConfirm(c.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">
                {c.name}
              </h3>
              <p className="text-sm font-medium text-indigo-600 bg-indigo-50 inline-block px-2 py-0.5 rounded-md mb-4">
                {c.ageGroup}
              </p>
              <p className="text-gray-500 text-sm line-clamp-2 mb-6 h-10">
                {c.description || 'No description provided.'}
              </p>
              
              <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-xs font-bold text-gray-500">
                    {teachers.find(t => t.uid === c.teacherId)?.displayName.charAt(0) || '?'}
                  </div>
                  <div className="text-xs">
                    <p className="text-gray-400 font-medium">Teacher</p>
                    <p className="text-gray-900 font-bold">
                      {teachers.find(t => t.uid === c.teacherId)?.displayName || 'Unassigned'}
                    </p>
                  </div>
                </div>
                <button className="p-2 bg-gray-50 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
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
                Are you sure you want to delete this class? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteClass(deleteConfirm)}
                  className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                >
                  Delete Now
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Class</h2>
                <form onSubmit={handleAddClass} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Class Name</label>
                    <input 
                      required
                      type="text"
                      value={newClass.name}
                      onChange={e => setNewClass({...newClass, name: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder="e.g. Junior High A"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Age Group</label>
                    <input 
                      required
                      type="text"
                      value={newClass.ageGroup}
                      onChange={e => setNewClass({...newClass, ageGroup: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder="e.g. 12-14 years"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Teacher</label>
                    <select 
                      value={newClass.teacherId}
                      onChange={e => setNewClass({...newClass, teacherId: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    >
                      <option value="">Select a teacher</option>
                      {teachers.map(t => <option key={t.uid} value={t.uid}>{t.displayName}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                    <textarea 
                      rows={3}
                      value={newClass.description}
                      onChange={e => setNewClass({...newClass, description: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none"
                      placeholder="Briefly describe the class goals..."
                    />
                  </div>
                  <div className="flex gap-3 mt-8">
                    <button 
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                    >
                      Create Class
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
