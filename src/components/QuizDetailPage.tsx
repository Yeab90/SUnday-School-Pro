import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Quiz, Course } from '../types';
import { 
  ArrowLeft, 
  HelpCircle, 
  Calendar, 
  CheckCircle2,
  AlertCircle,
  Play
} from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { safeDate } from '../lib/utils';

export function QuizDetailPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!quizId) return;
      try {
        const quizSnap = await getDoc(doc(db, 'quizzes', quizId));
        if (quizSnap.exists()) {
          const data = { id: quizSnap.id, ...quizSnap.data() } as Quiz;
          setQuiz(data);
          
          const courseSnap = await getDoc(doc(db, 'courses', data.courseId));
          if (courseSnap.exists()) {
            setCourse({ id: courseSnap.id, ...courseSnap.data() } as Course);
          }
        }
      } catch (err) {
        console.error("Error fetching quiz:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [quizId]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading quiz...</div>;
  if (!quiz) return <div className="p-8 text-center text-gray-500">Quiz not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <button 
        onClick={() => navigate(-1)} 
        className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors font-medium"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-8 md:p-12">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="px-4 py-1.5 bg-amber-50 text-amber-600 rounded-full text-xs font-black uppercase tracking-wider">
              Quiz
            </span>
            {course && (
              <span className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-xs font-black uppercase tracking-wider">
                {course.title}
              </span>
            )}
          </div>

          <h1 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">
            {quiz.title}
          </h1>

          <div className="flex flex-wrap gap-6 mb-12">
            <div className="flex items-center gap-2 text-gray-500">
              <HelpCircle className="w-5 h-5 text-amber-500" />
              <span className="text-sm font-bold">Multiple Choice Questions</span>
            </div>
            <div className="flex items-center gap-2 text-gray-500">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span className="text-sm font-bold">{quiz.points} Points Available</span>
            </div>
          </div>

          <div className="prose prose-amber max-w-none mb-12">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Description</h3>
            <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
              {quiz.description}
            </p>
          </div>

          <div className="bg-blue-50 rounded-3xl p-8 border border-blue-100">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-white rounded-2xl text-blue-600 shadow-sm">
                <Play className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-blue-900 mb-2">Ready to start?</h4>
                <p className="text-blue-800/80 text-sm leading-relaxed mb-6">
                  This quiz will test your knowledge of the lessons covered in this course. 
                  Make sure you've reviewed all the materials before starting.
                </p>
                <button className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">
                  Start Quiz Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
