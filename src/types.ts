export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  classId?: string;
  children?: string[];
  createdAt: string;
  points?: number;
  badges?: string[];
  approved?: boolean;
}

export interface SundayClass {
  id: string;
  name: string;
  ageGroup: string;
  teacherId?: string;
  description?: string;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  date: string;
  students: Record<string, boolean>;
  markedBy: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  classId: string;
  teacherId: string;
  createdAt: string;
  thumbnail?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  content: string;
  date: string;
  videoUrl?: string;
  pdfUrl?: string;
  bibleReferences?: string[];
  memoryVerse?: string;
  teacherId: string;
  order: number;
}

export interface Assignment {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  description: string;
  dueDate: string;
  points: number;
  teacherId: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  content: string;
  submittedAt: string;
  grade?: number;
  feedback?: string;
  gradedBy?: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  description: string;
  teacherId: string;
  points: number;
}

export interface Question {
  id: string;
  quizId: string;
  text: string;
  type: 'multiple-choice' | 'true-false' | 'short-answer';
  options?: string[];
  correctAnswer: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  studentId: string;
  score: number;
  answers: Record<string, string>;
  completedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  targetClassId?: string; // If null, it's for everyone
  senderId: string;
  timestamp: string;
}

export interface Donation {
  id: string;
  studentId: string;
  amount: number;
  status: 'paid' | 'pending';
  date: string;
  description?: string;
  screenshotUrl?: string;
}
