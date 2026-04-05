import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, getDocs, doc, getDoc, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import { Course, Lesson, Assignment, Quiz } from '../types';
import { 
  BookOpen, 
  FileText, 
  HelpCircle, 
  Plus, 
  Trash2, 
  ChevronRight, 
  Play, 
  Clock, 
  Calendar,
  CheckCircle2,
  ArrowLeft,
  GraduationCap,
  X,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, safeDate } from '../lib/utils';
import { format } from 'date-fns';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { profile } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'lessons' | 'assignments' | 'quizzes'>('lessons');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string, type: 'lesson' | 'assignment' | 'quiz' } | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // New Lesson State
  const [newLesson, setNewLesson] = useState({
    title: '',
    content: '',
    videoUrl: '',
    pdfUrl: '',
    memoryVerse: '',
    bibleReferences: '',
    order: 0
  });

  // New Assignment State
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    dueDate: '',
    points: 10
  });

  // New Quiz State
  const [newQuiz, setNewQuiz] = useState({
    title: '',
    description: '',
    points: 20
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!courseId) return;
      const timeout = setTimeout(() => setLoading(false), 10000);
      try {
        const courseSnap = await getDoc(doc(db, 'courses', courseId));
        if (courseSnap.exists()) {
          setCourse({ id: courseSnap.id, ...courseSnap.data() } as Course);
        }

        const lessonsSnap = await getDocs(query(collection(db, 'lessons'), where('courseId', '==', courseId)));
        setLessons(lessonsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lesson)).sort((a, b) => a.order - b.order));

        const assignmentsSnap = await getDocs(query(collection(db, 'assignments'), where('courseId', '==', courseId)));
        setAssignments(assignmentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Assignment)));

        const quizzesSnap = await getDocs(query(collection(db, 'quizzes'), where('courseId', '==', courseId)));
        setQuizzes(quizzesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quiz)));
      } catch (err) {
        console.error("Error fetching course details:", err);
      } finally {
        clearTimeout(timeout);
        setLoading(false);
      }
    };
    fetchData();
  }, [courseId]);

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    const path = 'lessons';
    try {
      const lessonData = {
        ...newLesson,
        courseId,
        bibleReferences: newLesson.bibleReferences.split(',').map(r => r.trim()),
        teacherId: profile?.uid,
        date: new Date().toISOString().split('T')[0]
      };
      const docRef = await addDoc(collection(db, 'lessons'), lessonData);
      setLessons(prev => [...prev, { id: docRef.id, ...lessonData } as Lesson].sort((a, b) => a.order - b.order));
      setShowAddModal(false);
      setNewLesson({ title: '', content: '', videoUrl: '', pdfUrl: '', memoryVerse: '', bibleReferences: '', order: lessons.length + 1 });
      setNotification({ type: 'success', message: 'Lesson added successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to add lesson.' });
    }
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    const path = 'assignments';
    try {
      const assignmentData = {
        ...newAssignment,
        courseId,
        teacherId: profile?.uid,
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, 'assignments'), assignmentData);
      setAssignments(prev => [...prev, { id: docRef.id, ...assignmentData } as Assignment]);
      setShowAddModal(false);
      setNewAssignment({ title: '', description: '', dueDate: '', points: 10 });
      setNotification({ type: 'success', message: 'Assignment created successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to create assignment.' });
    }
  };

  const handleAddQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    const path = 'quizzes';
    try {
      const quizData = {
        ...newQuiz,
        courseId,
        teacherId: profile?.uid,
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, 'quizzes'), quizData);
      setQuizzes(prev => [...prev, { id: docRef.id, ...quizData } as Quiz]);
      setShowAddModal(false);
      setNewQuiz({ title: '', description: '', points: 20 });
      setNotification({ type: 'success', message: 'Quiz created successfully!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
      setNotification({ type: 'error', message: 'Failed to create quiz.' });
    }
  };

  const handleDeleteLesson = async (id: string) => {
    const path = `lessons/${id}`;
    try {
      await deleteDoc(doc(db, 'lessons', id));
      setLessons(prev => prev.filter(l => l.id !== id));
      setNotification({ type: 'success', message: 'Lesson deleted successfully!' });
      setDeleteConfirm(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
      setNotification({ type: 'error', message: 'Failed to delete lesson.' });
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    const path = `assignments/${id}`;
    try {
      await deleteDoc(doc(db, 'assignments', id));
      setAssignments(prev => prev.filter(a => a.id !== id));
      setNotification({ type: 'success', message: 'Assignment deleted successfully!' });
      setDeleteConfirm(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
      setNotification({ type: 'error', message: 'Failed to delete assignment.' });
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    const path = `quizzes/${id}`;
    try {
      await deleteDoc(doc(db, 'quizzes', id));
      setQuizzes(prev => prev.filter(q => q.id !== id));
      setNotification({ type: 'success', message: 'Quiz deleted successfully!' });
      setDeleteConfirm(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
      setNotification({ type: 'error', message: 'Failed to delete quiz.' });
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading course...</div>;
  if (!course) return <div className="p-8 text-center text-gray-500">Course not found.</div>;

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <Link to="/courses" className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4" />
          Back to Courses
        </Link>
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
      </div>

      <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full -translate-y-1/2 translate-x-1/2 -z-10 opacity-50" />
        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-start">
          <div className="w-24 h-24 md:w-32 md:h-32 bg-blue-600 rounded-3xl flex items-center justify-center text-white shrink-0 shadow-xl shadow-blue-200">
            <GraduationCap className="w-12 h-12 md:w-16 md:h-16" />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">{course.title}</h1>
            <p className="text-gray-500 mt-2 text-sm md:text-base max-w-2xl">{course.description}</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3 md:gap-4 mt-6">
              <div className="flex items-center gap-2 text-xs md:text-sm font-medium text-gray-400 bg-gray-50 px-3 md:px-4 py-2 rounded-xl">
                <BookOpen className="w-4 h-4 text-blue-600" />
                {lessons.length} Lessons
              </div>
              <div className="flex items-center gap-2 text-xs md:text-sm font-medium text-gray-400 bg-gray-50 px-3 md:px-4 py-2 rounded-xl">
                <FileText className="w-4 h-4 text-indigo-600" />
                {assignments.length} Assignments
              </div>
              <div className="flex items-center gap-2 text-xs md:text-sm font-medium text-gray-400 bg-gray-50 px-3 md:px-4 py-2 rounded-xl">
                <HelpCircle className="w-4 h-4 text-amber-500" />
                {quizzes.length} Quizzes
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2 p-1 bg-gray-100 rounded-2xl w-full sm:w-fit overflow-x-auto no-scrollbar">
        {(['lessons', 'assignments', 'quizzes'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-sm font-bold transition-all capitalize whitespace-nowrap",
              activeTab === tab 
                ? "bg-white text-blue-600 shadow-sm" 
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 capitalize">{activeTab}</h2>
          {(profile?.role === 'admin' || profile?.role === 'teacher') && (
            <button 
              onClick={() => setShowAddModal(true)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              <Plus className="w-4 h-4" />
              Add {activeTab.slice(0, -1)}
            </button>
          )}
        </div>

        {activeTab === 'lessons' && (
          <div className="grid grid-cols-1 gap-4">
            {lessons.map((lesson, index) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                key={lesson.id}
                className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-6 group hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 font-black shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  {lesson.order || index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 truncate group-hover:text-blue-600 transition-colors">{lesson.title}</h3>
                  <div className="flex items-center gap-4 mt-1">
                    {lesson.videoUrl && (
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Play className="w-3 h-3 text-blue-500" />
                        Video
                      </span>
                    )}
                    {lesson.pdfUrl && (
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <FileText className="w-3 h-3 text-indigo-500" />
                        PDF
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <Calendar className="w-3 h-3" />
                      {format(safeDate(lesson.date), 'MMM dd')}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {(profile?.role === 'admin' || profile?.uid === lesson.teacherId) && (
                    <button 
                      onClick={() => setDeleteConfirm({ id: lesson.id, type: 'lesson' })}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                  <Link 
                    to={`/lessons/${lesson.id}`}
                    className="p-3 bg-gray-50 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Link>
                </div>
              </motion.div>
            ))}
            {lessons.length === 0 && (
              <div className="text-center py-12 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
                <BookOpen className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400">No lessons added yet.</p>
              </div>
            )}
          </div>
        )}

        {/* Assignments and Quizzes tabs would follow similar patterns */}
        {activeTab === 'assignments' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                      {assignment.points} Points
                    </span>
                    {(profile?.role === 'admin' || profile?.uid === assignment.teacherId) && (
                      <button 
                        onClick={() => setDeleteConfirm({ id: assignment.id, type: 'assignment' })}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{assignment.title}</h3>
                <p className="text-gray-500 text-sm line-clamp-2 mb-6">{assignment.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
                    <Clock className="w-4 h-4 text-amber-500" />
                    Due: {format(safeDate(assignment.dueDate), 'MMM dd, yyyy')}
                  </div>
                  <Link to={`/assignments/${assignment.id}`} className="text-blue-600 text-sm font-bold hover:underline">
                    View Task
                  </Link>
                </div>
              </div>
            ))}
            {assignments.length === 0 && (
              <div className="col-span-full text-center py-12 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
                <FileText className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400">No assignments posted yet.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'quizzes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-amber-50 rounded-2xl text-amber-600">
                    <HelpCircle className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
                      {quiz.points} Points
                    </span>
                    {(profile?.role === 'admin' || profile?.uid === quiz.teacherId) && (
                      <button 
                        onClick={() => setDeleteConfirm({ id: quiz.id, type: 'quiz' })}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{quiz.title}</h3>
                <p className="text-gray-500 text-sm line-clamp-2 mb-6">{quiz.description}</p>
                <Link 
                  to={`/quizzes/${quiz.id}`}
                  className="w-full py-3 bg-amber-50 text-amber-600 font-bold rounded-xl hover:bg-amber-100 transition-all flex items-center justify-center gap-2"
                >
                  Start Quiz
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
            {quizzes.length === 0 && (
              <div className="col-span-full text-center py-12 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
                <HelpCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-400">No quizzes available yet.</p>
              </div>
            )}
          </div>
        )}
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
                Are you sure you want to delete this {deleteConfirm.type}? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    if (deleteConfirm.type === 'lesson') handleDeleteLesson(deleteConfirm.id);
                    else if (deleteConfirm.type === 'assignment') handleDeleteAssignment(deleteConfirm.id);
                    else if (deleteConfirm.type === 'quiz') handleDeleteQuiz(deleteConfirm.id);
                  }}
                  className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                >
                  Delete Now
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showAddModal && activeTab === 'lessons' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8 max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Add New Lesson</h2>
                <form onSubmit={handleAddLesson} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Title</label>
                      <input required type="text" value={newLesson.title} onChange={e => setNewLesson({...newLesson, title: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Order</label>
                      <input 
                        type="number" 
                        value={isNaN(newLesson.order) ? '' : newLesson.order} 
                        onChange={e => {
                          const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                          setNewLesson({...newLesson, order: isNaN(val) ? 0 : val});
                        }} 
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Content</label>
                    <textarea rows={4} value={newLesson.content} onChange={e => setNewLesson({...newLesson, content: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Video URL</label>
                      <input type="text" value={newLesson.videoUrl} onChange={e => setNewLesson({...newLesson, videoUrl: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">PDF URL</label>
                      <input type="text" value={newLesson.pdfUrl} onChange={e => setNewLesson({...newLesson, pdfUrl: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Memory Verse</label>
                    <input type="text" value={newLesson.memoryVerse} onChange={e => setNewLesson({...newLesson, memoryVerse: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Bible References (comma separated)</label>
                    <input type="text" value={newLesson.bibleReferences} onChange={e => setNewLesson({...newLesson, bibleReferences: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="John 3:16, Genesis 1:1" />
                  </div>
                  <div className="flex gap-3 mt-8">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-all">Cancel</button>
                    <button type="submit" className="flex-1 py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">Add Lesson</button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}

        {showAddModal && activeTab === 'assignments' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Create Assignment</h2>
                <form onSubmit={handleAddAssignment} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Title</label>
                    <input required type="text" value={newAssignment.title} onChange={e => setNewAssignment({...newAssignment, title: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                    <textarea rows={3} value={newAssignment.description} onChange={e => setNewAssignment({...newAssignment, description: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Due Date</label>
                      <input required type="date" value={newAssignment.dueDate} onChange={e => setNewAssignment({...newAssignment, dueDate: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Points</label>
                      <input 
                        type="number" 
                        value={isNaN(newAssignment.points) ? '' : newAssignment.points} 
                        onChange={e => {
                          const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                          setNewAssignment({...newAssignment, points: isNaN(val) ? 0 : val});
                        }} 
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 mt-8">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-all">Cancel</button>
                    <button type="submit" className="flex-1 py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">Create Assignment</button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}

        {showAddModal && activeTab === 'quizzes' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Create Quiz</h2>
                <form onSubmit={handleAddQuiz} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Title</label>
                    <input required type="text" value={newQuiz.title} onChange={e => setNewQuiz({...newQuiz, title: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                    <textarea rows={3} value={newQuiz.description} onChange={e => setNewQuiz({...newQuiz, description: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Total Points</label>
                    <input 
                      type="number" 
                      value={isNaN(newQuiz.points) ? '' : newQuiz.points} 
                      onChange={e => {
                        const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                        setNewQuiz({...newQuiz, points: isNaN(val) ? 0 : val});
                      }} 
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                  <div className="flex gap-3 mt-8">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 px-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-all">Cancel</button>
                    <button type="submit" className="flex-1 py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">Create Quiz</button>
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
