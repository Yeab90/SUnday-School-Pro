import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { 
  Users, 
  BookOpen, 
  Calendar, 
  TrendingUp, 
  CheckCircle2, 
  Clock,
  ArrowUpRight,
  Plus,
  Play,
  GraduationCap,
  FileText,
  Star,
  Award,
  ChevronRight,
  Heart,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { cn, safeDate } from '../lib/utils';
import { BibleVerse } from './BibleVerse';

import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    students: 0,
    classes: 0,
    lessons: 0,
    courses: 0,
    assignments: 0,
    attendanceRate: 92
  });
  const [recentLessons, setRecentLessons] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [atRiskStudents, setAtRiskStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      // Add a timeout to prevent indefinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Stats fetch timed out")), 10000)
      );

      const path = 'dashboard/stats';
      try {
        const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
        const attendanceQuery = query(collection(db, 'attendance'), orderBy('date', 'desc'));
        
        const [studentsSnap, classesSnap, lessonsSnap, coursesSnap, assignmentsSnap, attendanceSnap] = await Promise.race([
          Promise.all([
            getDocs(studentsQuery),
            getDocs(collection(db, 'classes')),
            getDocs(collection(db, 'lessons')),
            getDocs(collection(db, 'courses')),
            getDocs(collection(db, 'assignments')),
            getDocs(attendanceQuery)
          ]),
          timeoutPromise
        ]) as any[];

        let attendanceRate = 0;
        const studentAttendanceMap: Record<string, { present: number, total: number, consecutiveAbsences: number, streakBroken: boolean }> = {};
        const studentsList = studentsSnap.docs.map((doc: any) => doc.data());

        if (attendanceSnap.size > 0) {
          let totalPresent = 0;
          let totalPossible = 0;
          
          const weeklyData: Record<string, { present: number, total: number }> = {};
          const attendanceRecords = attendanceSnap.docs.map((doc: any) => doc.data());

          attendanceRecords.forEach((data: any) => {
            const studentsMap = data.students || {};
            const studentIds = Object.keys(studentsMap);
            
            const weekKey = format(new Date(data.date), 'MMM dd');
            if (!weeklyData[weekKey]) weeklyData[weekKey] = { present: 0, total: 0 };

            studentIds.forEach(sid => {
              const isPresent = studentsMap[sid];
              if (!studentAttendanceMap[sid]) studentAttendanceMap[sid] = { present: 0, total: 0, consecutiveAbsences: 0, streakBroken: false };
              
              studentAttendanceMap[sid].total++;
              weeklyData[weekKey].total++;
              totalPossible++;
              
              if (isPresent) {
                studentAttendanceMap[sid].present++;
                weeklyData[weekKey].present++;
                totalPresent++;
                studentAttendanceMap[sid].streakBroken = true;
              } else if (!studentAttendanceMap[sid].streakBroken) {
                studentAttendanceMap[sid].consecutiveAbsences++;
              }
            });
          });

          if (totalPossible > 0) {
            attendanceRate = Math.round((totalPresent / totalPossible) * 100);
          }

          // Identify at-risk students
          const atRisk = studentsList
            .map((s: any) => ({
              ...s,
              consecutiveAbsences: studentAttendanceMap[s.uid]?.consecutiveAbsences || 0
            }))
            .filter((s: any) => s.consecutiveAbsences >= 5)
            .slice(0, 5);
          setAtRiskStudents(atRisk);

          // Format chart data (limit to last 6 unique weeks for display)
          const formattedChartData = Object.entries(weeklyData)
            .map(([name, stats]) => ({
              name,
              attendance: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0
            }))
            .reverse()
            .slice(-6);
          setChartData(formattedChartData);
        } else {
          // Fallback chart data if no attendance records
          setChartData([
            { name: 'Week 1', attendance: 0 },
            { name: 'Week 2', attendance: 0 },
            { name: 'Week 3', attendance: 0 },
            { name: 'Week 4', attendance: 0 },
          ]);
        }

        const studentRate = profile?.role === 'student' && studentAttendanceMap[profile.uid]
          ? Math.round((studentAttendanceMap[profile.uid].present / studentAttendanceMap[profile.uid].total) * 100)
          : attendanceRate;

        setStats({
          students: studentsSnap.size,
          classes: classesSnap.size,
          lessons: lessonsSnap.size,
          courses: coursesSnap.size,
          assignments: assignmentsSnap.size,
          attendanceRate: studentRate
        });

        setRecentLessons(lessonsSnap.docs.slice(0, 3).map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const StatCard = ({ icon: Icon, label, value, color, trend }: any) => (
    <motion.div 
      whileHover={{ y: -4 }}
      className="bg-white p-4 md:p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col gap-3 md:gap-4"
    >
      <div className="flex justify-between items-start">
        <div className={cn("p-2 md:p-3 rounded-2xl", color)}>
          <Icon className="w-5 h-5 md:w-6 md:h-6 text-white" />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-green-600 text-xs md:text-sm font-medium bg-green-50 px-2 py-1 rounded-lg">
            <TrendingUp className="w-3 h-3 md:w-4 md:h-4" />
            {trend}%
          </div>
        )}
      </div>
      <div>
        <p className="text-gray-500 text-xs md:text-sm font-medium">{label}</p>
        <h3 className="text-xl md:text-2xl font-bold text-gray-900 mt-1">{value}</h3>
      </div>
    </motion.div>
  );

  if (loading) {
    return <div className="animate-pulse space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1,2,3,4].map(i => <div key={i} className="h-32 bg-gray-200 rounded-3xl" />)}
      </div>
      <div className="h-96 bg-gray-200 rounded-3xl" />
    </div>;
  }

  const adminStats = [
    { label: 'Total Students', value: stats.students, icon: Users, color: 'bg-blue-600', trend: 12 },
    { label: 'Active Classes', value: stats.classes, icon: GraduationCap, color: 'bg-indigo-600' },
    { label: 'Courses', value: stats.courses, icon: BookOpen, color: 'bg-amber-500', trend: 8 },
    { label: 'Attendance Rate', value: `${stats.attendanceRate}%`, icon: CheckCircle2, color: 'bg-emerald-600' },
  ];

  const studentStats = [
    { label: 'My Courses', value: stats.courses, icon: GraduationCap, color: 'bg-blue-600' },
    { label: 'Assignments', value: stats.assignments, icon: FileText, color: 'bg-indigo-600' },
    { label: 'My Points', value: profile?.points || 0, icon: Star, color: 'bg-amber-500' },
    { label: 'Attendance', value: `${stats.attendanceRate}%`, icon: CheckCircle2, color: 'bg-emerald-600' },
  ];

  const displayStats = profile?.role === 'student' ? studentStats : adminStats;

  return (
    <div className="space-y-6 md:space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight">
            Welcome back, <span className="text-blue-600">{profile?.displayName.split(' ')[0]}</span>!
          </h1>
          <p className="text-gray-500 mt-2 font-medium text-sm md:text-base">Here's what's happening in your Sunday School today.</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm self-start md:self-auto">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="pr-4">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Today</p>
            <p className="text-sm font-bold text-gray-900">{format(new Date(), 'MMMM dd, yyyy')}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        <div className="lg:col-span-2 space-y-6 md:space-y-8">
          {profile?.role !== 'student' && atRiskStudents.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-100 p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center gap-4 text-red-700"
            >
              <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-lg">Attendance Alert</p>
                <p className="text-sm opacity-90">
                  {atRiskStudents.length} student(s) have been absent for 5+ consecutive days.
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {atRiskStudents.map(s => (
                    <span key={s.uid} className="px-2 py-1 bg-red-100 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                      {s.displayName} ({s.consecutiveAbsences}d)
                    </span>
                  ))}
                </div>
              </div>
              <Link 
                to="/students" 
                className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200 shrink-0"
              >
                Manage Students
              </Link>
            </motion.div>
          )}
          
          <BibleVerse />
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {displayStats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>

          <div className="bg-white p-5 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <h3 className="text-lg md:text-xl font-bold text-gray-900">Attendance Overview</h3>
              <select className="bg-gray-50 border-none rounded-lg text-sm font-medium focus:ring-0 w-full sm:w-auto">
                <option>Last 6 Weeks</option>
                <option>Last 3 Months</option>
              </select>
            </div>
            <div className="h-64 md:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorAttendance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="attendance" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorAttendance)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {profile?.role === 'student' && recentLessons.length > 0 && (
            <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">Continue Learning</h3>
                <Link to="/courses" className="text-sm font-bold text-blue-600 hover:underline">View All</Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recentLessons.map((lesson) => (
                  <Link 
                    key={lesson.id} 
                    to={`/lessons/${lesson.id}`}
                    className="group p-4 bg-gray-50 rounded-2xl border border-transparent hover:border-blue-200 hover:bg-blue-50/30 transition-all"
                  >
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 mb-3 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <Play className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-sm mb-1 group-hover:text-blue-600 transition-colors truncate">{lesson.title}</h4>
                    <p className="text-xs text-gray-400 font-medium">Lesson {lesson.order || 1}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-8">
          <div className="bg-gradient-to-br from-pink-600 to-rose-700 p-8 rounded-3xl text-white shadow-xl shadow-pink-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-white/20 rounded-xl">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg">Support Us</h3>
            </div>
            <p className="text-pink-50 text-sm mb-6">
              Your donations help us provide better learning materials and organize activities for our students.
            </p>
            <Link to="/donations" className="w-full py-3 bg-white text-pink-600 font-bold rounded-xl hover:bg-pink-50 transition-all block text-center">
              Make a Donation
            </Link>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-3xl text-white shadow-xl shadow-indigo-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-white/20 rounded-xl">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg">My Progress</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold mb-2 uppercase tracking-wider text-indigo-100">
                  <span>Attendance</span>
                  <span>{stats.attendanceRate}%</span>
                </div>
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${stats.attendanceRate}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-2 uppercase tracking-wider text-indigo-100">
                  <span>Course Completion</span>
                  <span>45%</span>
                </div>
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white w-[45%] rounded-full" />
                </div>
              </div>
            </div>
            <button className="w-full mt-8 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-all">
              View Full Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
