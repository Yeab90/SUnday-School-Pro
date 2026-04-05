import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { SundayClass, UserProfile } from '../types';
import { format } from 'date-fns';
import { Check, X, Save, Calendar as CalendarIcon, Users, Search, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function AttendancePage() {
  const { profile } = useAuth();
  const [classes, setClasses] = useState<SundayClass[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [allAttendance, setAllAttendance] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        let q = collection(db, 'classes');
        if (profile?.role === 'teacher') {
          q = query(collection(db, 'classes'), where('teacherId', '==', profile.uid)) as any;
        }
        const snap = await getDocs(q);
        const classesData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SundayClass));
        setClasses(classesData);
        if (classesData.length > 0) setSelectedClass(classesData[0].id);
      } catch (err) {
        console.error("Error fetching classes:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchClasses();
  }, [profile]);

  useEffect(() => {
    const fetchStudents = async () => {
      if (!selectedClass) return;
      setLoading(true);
      try {
        const q = query(collection(db, 'users'), where('role', '==', 'student'), where('classId', '==', selectedClass));
        const snap = await getDocs(q);
        const studentsData = snap.docs.map(doc => doc.data() as UserProfile);
        setStudents(studentsData);
        
        // Reset attendance map
        const initialAttendance: Record<string, boolean> = {};
        studentsData.forEach(s => initialAttendance[s.uid] = false);
        setAttendance(initialAttendance);

        // Check if attendance already marked for this date
        const attSnap = await getDocs(query(
          collection(db, 'attendance'), 
          where('classId', '==', selectedClass),
          where('date', '==', date)
        ));
        if (!attSnap.empty) {
          const existing = attSnap.docs[0].data();
          setAttendance(existing.students);
        }

        // Fetch all attendance for this class to calculate consecutive absences
        const allAttSnap = await getDocs(query(
          collection(db, 'attendance'),
          where('classId', '==', selectedClass),
          orderBy('date', 'desc')
        ));
        setAllAttendance(allAttSnap.docs.map(doc => doc.data()));
      } catch (err) {
        console.error("Error fetching students:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [selectedClass, date]);

  const toggleAttendance = (studentId: string) => {
    setAttendance(prev => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const getConsecutiveAbsences = (studentId: string) => {
    let count = 0;
    // Sort attendance by date descending
    const sortedAttendance = [...allAttendance].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    for (const record of sortedAttendance) {
      if (record.date === date) continue; // Skip current date being marked
      const wasPresent = record.students?.[studentId];
      if (wasPresent) break;
      count++;
    }
    return count;
  };

  const handleSave = async () => {
    setSaving(true);
    const path = 'attendance';
    try {
      const attSnap = await getDocs(query(
        collection(db, 'attendance'), 
        where('classId', '==', selectedClass),
        where('date', '==', date)
      ));

      const data = {
        classId: selectedClass,
        date,
        students: attendance,
        markedBy: profile?.uid,
        updatedAt: serverTimestamp()
      };

      if (!attSnap.empty) {
        await updateDoc(doc(db, 'attendance', attSnap.docs[0].id), data);
      } else {
        await addDoc(collection(db, 'attendance'), data);
      }
      setNotification({ type: 'success', message: 'Attendance saved successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to save attendance.' });
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter(s => 
    s.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Attendance</h1>
          <p className="text-gray-500 mt-1 text-sm md:text-base">Mark and track student presence.</p>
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
                {notification.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                {notification.message}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="relative flex-1 sm:flex-none">
            <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="date" 
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <button 
            onClick={handleSave}
            disabled={saving || !selectedClass}
            className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Select Class</h3>
            <div className="space-y-2">
              {classes.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedClass(c.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 rounded-xl transition-all duration-200",
                    selectedClass === c.id 
                      ? "bg-blue-50 text-blue-700 font-semibold border border-blue-100" 
                      : "text-gray-600 hover:bg-gray-50"
                  )}
                >
                  {c.name}
                  <p className="text-xs font-normal text-gray-400 mt-0.5">{c.ageGroup}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-blue-600 p-6 rounded-3xl text-white shadow-lg shadow-blue-200">
            <div className="flex items-center gap-3 mb-4">
              <Users className="w-6 h-6" />
              <h3 className="font-bold">Quick Stats</h3>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-blue-100 text-sm">Total Students</span>
                <span className="text-xl font-bold">{students.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-blue-100 text-sm">Present Today</span>
                <span className="text-xl font-bold">{Object.values(attendance).filter(v => v).length}</span>
              </div>
              <div className="w-full bg-blue-500 rounded-full h-2 mt-2">
                <div 
                  className="bg-white h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${(Object.values(attendance).filter(v => v).length / (students.length || 1)) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input 
                type="text" 
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-6 py-4 text-sm font-semibold text-gray-600">Student Name</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-600">Email</th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-center">Status</th>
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
                            {consecutiveAbsences > 0 && (
                              <p className={cn(
                                "text-[10px] font-bold uppercase tracking-wider",
                                isAtRisk ? "text-red-500" : "text-amber-500"
                              )}>
                                {consecutiveAbsences} consecutive absences
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-sm">{student.email}</td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => setAttendance(prev => ({ ...prev, [student.uid]: true }))}
                            className={cn(
                              "p-2 rounded-xl transition-all",
                              attendance[student.uid] 
                                ? "bg-emerald-100 text-emerald-600" 
                                : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                            )}
                          >
                            <Check className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setAttendance(prev => ({ ...prev, [student.uid]: false }))}
                            className={cn(
                              "p-2 rounded-xl transition-all",
                              attendance[student.uid] === false
                                ? "bg-red-100 text-red-600" 
                                : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                            )}
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center text-gray-400">
                      <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      No students found for this class.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
