import React, { useEffect, useState } from 'react';
import { collection, getDocs, updateDoc, doc, query, where, setDoc, serverTimestamp, deleteDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { UserProfile, SundayClass, AttendanceRecord } from '../types';
import { Search, UserPlus, GraduationCap, Mail, Shield, MoreVertical, Filter, Plus, X, CheckCircle2, Trash2, AlertTriangle, Clock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, safeDate } from '../lib/utils';
import { format } from 'date-fns';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function StudentsPage() {
  const { profile } = useAuth();
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [classes, setClasses] = useState<SundayClass[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [newStudent, setNewStudent] = useState({
    displayName: '',
    email: '',
    classId: ''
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
        const studentsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
        setStudents(studentsSnap.docs.map(doc => doc.data() as UserProfile));

        const classesSnap = await getDocs(collection(db, 'classes'));
        setClasses(classesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SundayClass)));

        const attendanceSnap = await getDocs(query(collection(db, 'attendance'), orderBy('date', 'desc')));
        setAttendance(attendanceSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord)));
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getConsecutiveAbsences = (studentId: string) => {
    let count = 0;
    // Filter attendance for the class the student is in
    const student = students.find(s => s.uid === studentId);
    if (!student || !student.classId) return 0;

    const relevantAttendance = attendance.filter(a => a.classId === student.classId);
    
    for (const record of relevantAttendance) {
      if (record.students[studentId] === false) {
        count++;
      } else if (record.students[studentId] === true) {
        // If they were present, the consecutive streak breaks
        break;
      }
      // If they aren't in the record at all, we don't count it as absent or present
    }
    return count;
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const tempUid = `temp_${Date.now()}`;
    const path = `users/${tempUid}`;
    try {
      // We use email as a temporary UID or generate a random one if we don't have Auth yet
      // In this flow, we create the Firestore document. When the user signs up with this email,
      // they will inherit this profile.
      const studentData: UserProfile = {
        uid: tempUid,
        email: newStudent.email,
        displayName: newStudent.displayName,
        role: 'student',
        classId: newStudent.classId,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', tempUid), {
        ...studentData,
        createdAt: serverTimestamp()
      });

      setStudents(prev => [studentData, ...prev]);
      setShowAddModal(false);
      setNewStudent({ displayName: '', email: '', classId: '' });
      setNotification({ type: 'success', message: 'Student profile created successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to create student profile.' });
    }
  };

  const handleAssignClass = async (studentId: string, classId: string) => {
    const path = `users/${studentId}`;
    try {
      await updateDoc(doc(db, 'users', studentId), { classId });
      setStudents(prev => prev.map(s => s.uid === studentId ? { ...s, classId } : s));
      setNotification({ type: 'success', message: 'Class assigned successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
      setNotification({ type: 'error', message: 'Failed to assign class.' });
    }
  };

  const handleDeleteStudent = async (id: string) => {
    const path = `users/${id}`;
    try {
      await deleteDoc(doc(db, 'users', id));
      setStudents(prev => prev.filter(s => s.uid !== id));
      setNotification({ type: 'success', message: 'Student profile deleted.' });
      setDeleteConfirm(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
      setNotification({ type: 'error', message: 'Failed to delete student profile.' });
    }
  };

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.displayName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         s.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClassFilter === 'all' || s.classId === selectedClassFilter;
    return matchesSearch && matchesClass;
  });

  if (profile?.role !== 'admin' && profile?.role !== 'teacher') {
    return <div className="p-8 text-center text-gray-500">Access Denied.</div>;
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Student Management</h1>
          <p className="text-gray-500 mt-1 text-sm md:text-base">View and assign students to Sunday School classes.</p>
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
                {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
                {notification.message}
              </motion.div>
            )}
          </AnimatePresence>
          {profile?.role === 'admin' && (
            <button 
              onClick={() => setShowAddModal(true)}
              className="flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              <Plus className="w-5 h-5" />
              Add Student
            </button>
          )}
        </div>
      </header>

      {students.filter(s => getConsecutiveAbsences(s.uid) >= 5).length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center gap-4 text-red-700"
        >
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="font-bold">Attendance Alert</p>
            <p className="text-sm">
              {students.filter(s => getConsecutiveAbsences(s.uid) >= 5).length} student(s) have been absent for 5 or more consecutive days.
            </p>
          </div>
        </motion.div>
      )}

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search students by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <Filter className="text-gray-400 w-5 h-5" />
            <select 
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="all">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Student</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Contact</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Assigned Class</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Attendance Alert</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredStudents.map((student) => {
                const consecutiveAbsences = getConsecutiveAbsences(student.uid);
                const isAtRisk = consecutiveAbsences >= 5;

                return (
                  <tr key={student.uid} className={cn(
                    "hover:bg-gray-50/50 transition-colors",
                    isAtRisk && "bg-red-50/30"
                  )}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center font-bold",
                          isAtRisk ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                        )}>
                          {student.displayName.charAt(0)}
                        </div>
                        <div>
                          <p className={cn(
                            "font-semibold",
                            isAtRisk ? "text-red-700" : "text-gray-900"
                          )}>{student.displayName}</p>
                          <p className="text-xs text-gray-400">Joined {format(safeDate(student.createdAt), 'MMM yyyy')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-500 text-sm">
                        <Mail className="w-4 h-4" />
                        {student.email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select 
                        value={student.classId || ''}
                        onChange={(e) => handleAssignClass(student.uid, e.target.value)}
                        className={cn(
                          "text-sm font-medium px-3 py-1.5 rounded-lg border-none focus:ring-2 focus:ring-blue-500 outline-none",
                          student.classId ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-500"
                        )}
                      >
                        <option value="">Unassigned</option>
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      {consecutiveAbsences > 0 ? (
                        <div className={cn(
                          "flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full w-fit",
                          isAtRisk ? "bg-red-100 text-red-600 animate-pulse" : "bg-amber-100 text-amber-600"
                        )}>
                          {isAtRisk ? <AlertCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                          {consecutiveAbsences} {consecutiveAbsences === 1 ? 'day' : 'days'} absent
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full w-fit">
                          <CheckCircle2 className="w-4 h-4" />
                          Present
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setDeleteConfirm(student.uid)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Student"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredStudents.length === 0 && !loading && (
            <div className="p-12 text-center text-gray-400">
              No students found matching your criteria.
            </div>
          )}
        </div>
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
                Are you sure you want to delete this student profile? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteStudent(deleteConfirm)}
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
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Add New Student</h2>
                  <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <form onSubmit={handleAddStudent} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                    <input 
                      required
                      type="text"
                      value={newStudent.displayName}
                      onChange={e => setNewStudent({...newStudent, displayName: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                    <input 
                      required
                      type="email"
                      value={newStudent.email}
                      onChange={e => setNewStudent({...newStudent, email: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder="e.g. john@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Class</label>
                    <select 
                      value={newStudent.classId}
                      onChange={e => setNewStudent({...newStudent, classId: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    >
                      <option value="">Unassigned</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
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
                      Create Profile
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
