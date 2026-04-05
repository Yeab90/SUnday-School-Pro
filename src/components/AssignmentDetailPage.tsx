import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Assignment, Course } from '../types';
import { 
  ArrowLeft, 
  FileText, 
  Calendar, 
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { safeDate } from '../lib/utils';

export function AssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!assignmentId) return;
      try {
        const assignmentSnap = await getDoc(doc(db, 'assignments', assignmentId));
        if (assignmentSnap.exists()) {
          const data = { id: assignmentSnap.id, ...assignmentSnap.data() } as Assignment;
          setAssignment(data);
          
          const courseSnap = await getDoc(doc(db, 'courses', data.courseId));
          if (courseSnap.exists()) {
            setCourse({ id: courseSnap.id, ...courseSnap.data() } as Course);
          }
        }
      } catch (err) {
        console.error("Error fetching assignment:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [assignmentId]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading assignment...</div>;
  if (!assignment) return <div className="p-8 text-center text-gray-500">Assignment not found.</div>;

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
            <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-xs font-black uppercase tracking-wider">
              Assignment
            </span>
            {course && (
              <span className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-xs font-black uppercase tracking-wider">
                {course.title}
              </span>
            )}
          </div>

          <h1 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">
            {assignment.title}
          </h1>

          <div className="flex flex-wrap gap-6 mb-12">
            <div className="flex items-center gap-2 text-gray-500">
              <Calendar className="w-5 h-5 text-indigo-500" />
              <span className="text-sm font-bold">Due: {format(safeDate(assignment.dueDate), 'MMMM dd, yyyy')}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-500">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span className="text-sm font-bold">{assignment.points} Points Available</span>
            </div>
          </div>

          <div className="prose prose-indigo max-w-none mb-12">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Instructions</h3>
            <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">
              {assignment.description}
            </p>
          </div>

          <div className="bg-amber-50 rounded-3xl p-8 border border-amber-100">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-white rounded-2xl text-amber-600 shadow-sm">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-amber-900 mb-2">Submission Guidelines</h4>
                <p className="text-amber-800/80 text-sm leading-relaxed">
                  Please complete your assignment and submit it to your teacher during the next Sunday School session. 
                  Make sure to include your name and the assignment title on your submission.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
