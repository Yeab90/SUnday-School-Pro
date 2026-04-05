import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './components/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './components/LoginPage';
import { Dashboard } from './components/Dashboard';
import { AttendancePage } from './components/AttendancePage';
import { LessonsPage } from './components/LessonsPage';
import { ClassesPage } from './components/ClassesPage';
import { StudentsPage } from './components/StudentsPage';
import { TeachersPage } from './components/TeachersPage';
import { SettingsPage } from './components/SettingsPage';
import { MyChildrenPage } from './components/MyChildrenPage';
import { CoursesPage } from './components/CoursesPage';
import { CourseDetailPage } from './components/CourseDetailPage';
import { LessonDetailPage } from './components/LessonDetailPage';
import { AssignmentDetailPage } from './components/AssignmentDetailPage';
import { QuizDetailPage } from './components/QuizDetailPage';
import { DonationsPage } from './components/DonationsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="teachers" element={<TeachersPage />} />
            <Route path="classes" element={<ClassesPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="courses/:courseId" element={<CourseDetailPage />} />
            <Route path="lessons" element={<LessonsPage />} />
            <Route path="lessons/:lessonId" element={<LessonDetailPage />} />
            <Route path="assignments/:assignmentId" element={<AssignmentDetailPage />} />
            <Route path="quizzes/:quizId" element={<QuizDetailPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="donations" element={<DonationsPage />} />
            <Route path="my-children" element={<MyChildrenPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
