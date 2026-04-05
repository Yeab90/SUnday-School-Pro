import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Lesson, Course } from '../types';
import { 
  ArrowLeft, 
  Play, 
  FileText, 
  Book, 
  Calendar, 
  User,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn, safeDate } from '../lib/utils';
import { format } from 'date-fns';

import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export function LessonDetailPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLesson = async () => {
      if (!lessonId) return;
      const path = `lessons/${lessonId}`;
      try {
        const lessonSnap = await getDoc(doc(db, 'lessons', lessonId));
        if (lessonSnap.exists()) {
          const lessonData = { id: lessonSnap.id, ...lessonSnap.data() } as Lesson;
          setLesson(lessonData);
          
          // Fetch course info
          const courseSnap = await getDoc(doc(db, 'courses', lessonData.courseId));
          if (courseSnap.exists()) {
            setCourse({ id: courseSnap.id, ...courseSnap.data() } as Course);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      } finally {
        setLoading(false);
      }
    };
    fetchLesson();
  }, [lessonId]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading lesson...</div>;
  if (!lesson) return <div className="p-8 text-center text-gray-500">Lesson not found.</div>;

  const getEmbedUrl = (url: string) => {
    if (url.includes('youtube.com/watch?v=')) {
      return url.replace('watch?v=', 'embed/');
    }
    if (url.includes('youtu.be/')) {
      return url.replace('youtu.be/', 'youtube.com/embed/');
    }
    return url;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <button 
          onClick={() => navigate(-1)} 
          className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        {course && (
          <Link to={`/courses/${course.id}`} className="text-xs md:text-sm font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-xl hover:bg-blue-100 transition-all">
            {course.title}
          </Link>
        )}
      </div>

      <div className="space-y-4">
        <h1 className="text-2xl md:text-4xl font-black text-gray-900 tracking-tight leading-tight">
          {lesson.title}
        </h1>
        <div className="flex flex-wrap gap-4 text-xs md:text-sm text-gray-400 font-medium">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            {format(safeDate(lesson.date), 'MMMM dd, yyyy')}
          </div>
          {lesson.teacherId && (
            <div className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              Instructor Lesson
            </div>
          )}
        </div>
      </div>

      {lesson.videoUrl && (
        <div className="aspect-video w-full bg-black rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl shadow-blue-100 border-2 md:border-4 border-white">
          <iframe 
            src={getEmbedUrl(lesson.videoUrl)}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        <div className="lg:col-span-2 space-y-6 md:space-y-8">
          <section className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Book className="w-5 h-5 text-blue-600" />
              Lesson Content
            </h2>
            <div className="prose prose-blue max-w-none text-sm md:text-base text-gray-600 leading-relaxed whitespace-pre-wrap">
              {lesson.content}
            </div>
          </section>

          {lesson.pdfUrl && (
            <section className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
              <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Study Materials & Books
              </h2>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <FileText className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">Lesson Handout / Book</p>
                    <p className="text-xs text-gray-400">PDF Document</p>
                  </div>
                </div>
                <a 
                  href={lesson.pdfUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-white text-blue-600 font-bold rounded-xl border border-gray-200 hover:border-blue-600 transition-all text-sm"
                >
                  Open PDF
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
              
              {/* PDF Preview Iframe if it's a direct link - Hidden on mobile for better UX */}
              <div className="mt-6 aspect-[3/4] w-full rounded-2xl overflow-hidden border border-gray-100 hidden sm:block">
                <iframe 
                  src={lesson.pdfUrl} 
                  className="w-full h-full"
                  title="PDF Preview"
                />
              </div>
            </section>
          )}
        </div>

        <div className="space-y-6">
          {lesson.memoryVerse && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-3xl text-white shadow-xl shadow-blue-200"
            >
              <h3 className="text-xs font-black uppercase tracking-widest opacity-70 mb-3">Memory Verse</h3>
              <p className="text-lg font-serif italic leading-relaxed">
                "{lesson.memoryVerse}"
              </p>
            </motion.div>
          )}

          {lesson.bibleReferences && lesson.bibleReferences.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 mb-4">Bible References</h3>
              <div className="space-y-2">
                {lesson.bibleReferences.map((ref, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 p-3 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    {ref}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
