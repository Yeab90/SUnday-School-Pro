import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { UserProfile, AttendanceRecord } from '../types';
import { Baby, Calendar, CheckCircle2, XCircle, Clock, BookOpen, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { cn, safeDate } from '../lib/utils';

import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function MyChildrenPage() {
  const { profile } = useAuth();
  const [children, setChildren] = useState<UserProfile[]>([]);
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChildrenData = async () => {
      if (!profile?.children || profile.children.length === 0) {
        setLoading(false);
        return;
      }
      const path = 'users/attendance';
      try {
        const childrenSnap = await getDocs(query(collection(db, 'users'), where('uid', 'in', profile.children)));
        const childrenData = childrenSnap.docs.map(doc => doc.data() as UserProfile);
        setChildren(childrenData);

        const attendanceMap: Record<string, AttendanceRecord[]> = {};
        for (const child of childrenData) {
          const attSnap = await getDocs(query(collection(db, 'attendance'), where('classId', '==', child.classId)));
          attendanceMap[child.uid] = attSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord));
        }
        setAttendance(attendanceMap);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      } finally {
        setLoading(false);
      }
    };
    fetchChildrenData();
  }, [profile]);

  if (profile?.role !== 'parent') {
    return <div className="p-8 text-center text-gray-500">Access Denied. Only parents can view this page.</div>;
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">My Children</h1>
        <p className="text-gray-500 mt-1 text-sm md:text-base">Monitor your child's Sunday School progress and attendance.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {children.map((child) => {
          const childAttendance = attendance[child.uid] || [];
          const presentCount = childAttendance.filter(a => a.students[child.uid]).length;
          const attendanceRate = childAttendance.length > 0 ? Math.round((presentCount / childAttendance.length) * 100) : 0;

          return (
            <motion.div 
              key={child.uid}
              className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <div className="p-8 bg-blue-600 text-white">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-bold backdrop-blur-sm">
                    {child.displayName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">{child.displayName}</h3>
                    <p className="text-blue-100 text-sm">Class ID: {child.classId || 'Not Assigned'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-8">
                  <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm">
                    <p className="text-blue-100 text-xs font-medium uppercase tracking-wider">Attendance Rate</p>
                    <p className="text-2xl font-bold mt-1">{attendanceRate}%</p>
                  </div>
                  <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-sm">
                    <p className="text-blue-100 text-xs font-medium uppercase tracking-wider">Lessons Completed</p>
                    <p className="text-2xl font-bold mt-1">12</p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Recent Attendance
                  </h4>
                  <div className="space-y-3">
                    {childAttendance.slice(0, 5).map((record) => (
                      <div key={record.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-gray-400" />
                          <span className="font-semibold text-gray-700">{format(safeDate(record.date), 'MMM dd, yyyy')}</span>
                        </div>
                        {record.students[child.uid] ? (
                          <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-sm bg-emerald-50 px-3 py-1 rounded-lg">
                            <CheckCircle2 className="w-4 h-4" />
                            Present
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-red-600 font-bold text-sm bg-red-50 px-3 py-1 rounded-lg">
                            <XCircle className="w-4 h-4" />
                            Absent
                          </div>
                        )}
                      </div>
                    ))}
                    {childAttendance.length === 0 && (
                      <p className="text-center py-6 text-gray-400 text-sm italic">No attendance records found.</p>
                    )}
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-50">
                  <button className="w-full py-4 bg-gray-50 text-blue-600 font-bold rounded-2xl hover:bg-blue-50 transition-all flex items-center justify-center gap-2">
                    View Full Learning Report
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
        {children.length === 0 && !loading && (
          <div className="lg:col-span-2 text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
            <Baby className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900">No children linked</h3>
            <p className="text-gray-400 max-w-xs mx-auto">Please contact the administrator to link your children's accounts to your profile.</p>
          </div>
        )}
      </div>
    </div>
  );
}
