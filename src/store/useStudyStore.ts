import { create } from 'zustand';
import { StudyAssignment, StudySession } from '@/lib/studyTypes';

interface StudyState {
  assignments: StudyAssignment[];
  addAssignment: (a: StudyAssignment) => void;
  removeAssignment: (id: string) => void;
  toggleSessionComplete: (assignmentId: string, sessionId: string) => void;
  studyStreak: number;
}

// Demo data – MBA assignments
const demoAssignments: StudyAssignment[] = [
  {
    id: 'sa1',
    courseName: 'MOR 531',
    assignmentName: 'Netflix Case Write-Up',
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
    estimatedHours: 4.5,
    splitSessions: true,
    sessionCount: 3,
    createdAt: new Date().toISOString(),
    sessions: [
      { id: 'ss1', assignmentId: 'sa1', courseName: 'MOR 531', assignmentName: 'Netflix Case Write-Up', sessionNumber: 1, totalSessions: 3, startHour: 14, startMin: 0, endHour: 15, endMin: 30, completed: true, dueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
      { id: 'ss2', assignmentId: 'sa1', courseName: 'MOR 531', assignmentName: 'Netflix Case Write-Up', sessionNumber: 2, totalSessions: 3, startHour: 19, startMin: 30, endHour: 21, endMin: 0, completed: false, dueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
      { id: 'ss3', assignmentId: 'sa1', courseName: 'MOR 531', assignmentName: 'Netflix Case Write-Up', sessionNumber: 3, totalSessions: 3, startHour: 10, startMin: 0, endHour: 11, endMin: 30, completed: false, dueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
    ],
  },
  {
    id: 'sa2',
    courseName: 'FBE 529',
    assignmentName: 'DCF Valuation Model',
    dueDate: new Date(Date.now() + 4 * 86400000).toISOString(),
    estimatedHours: 6,
    splitSessions: true,
    sessionCount: 4,
    createdAt: new Date().toISOString(),
    sessions: [
      { id: 'ss4', assignmentId: 'sa2', courseName: 'FBE 529', assignmentName: 'DCF Valuation Model', sessionNumber: 1, totalSessions: 4, startHour: 19, startMin: 0, endHour: 20, endMin: 30, completed: true, dueDate: new Date(Date.now() + 4 * 86400000).toISOString() },
      { id: 'ss5', assignmentId: 'sa2', courseName: 'FBE 529', assignmentName: 'DCF Valuation Model', sessionNumber: 2, totalSessions: 4, startHour: 14, startMin: 0, endHour: 15, endMin: 30, completed: true, dueDate: new Date(Date.now() + 4 * 86400000).toISOString() },
      { id: 'ss6', assignmentId: 'sa2', courseName: 'FBE 529', assignmentName: 'DCF Valuation Model', sessionNumber: 3, totalSessions: 4, startHour: 13, startMin: 0, endHour: 14, endMin: 30, completed: false, dueDate: new Date(Date.now() + 4 * 86400000).toISOString() },
      { id: 'ss7', assignmentId: 'sa2', courseName: 'FBE 529', assignmentName: 'DCF Valuation Model', sessionNumber: 4, totalSessions: 4, startHour: 19, startMin: 0, endHour: 20, endMin: 30, completed: false, dueDate: new Date(Date.now() + 4 * 86400000).toISOString() },
    ],
  },
];

export const useStudyStore = create<StudyState>((set) => ({
  assignments: demoAssignments,
  studyStreak: 7,
  addAssignment: (a) => set((s) => ({ assignments: [...s.assignments, a] })),
  removeAssignment: (id) => set((s) => ({ assignments: s.assignments.filter((a) => a.id !== id) })),
  toggleSessionComplete: (assignmentId, sessionId) =>
    set((s) => ({
      assignments: s.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              sessions: a.sessions.map((ss) =>
                ss.id === sessionId ? { ...ss, completed: !ss.completed } : ss
              ),
            }
          : a
      ),
    })),
}));
