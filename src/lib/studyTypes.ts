export interface StudySession {
  id: string;
  assignmentId: string;
  courseName: string;
  assignmentName: string;
  sessionNumber: number;
  totalSessions: number;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  dayOfWeek?: number;
  location?: string;
  completed: boolean;
  dueDate: string; // ISO date string
}

export interface StudyAssignment {
  id: string;
  courseName: string;
  assignmentName: string;
  dueDate: string;
  estimatedHours: number;
  splitSessions: boolean;
  sessionCount: number;
  sessions: StudySession[];
  createdAt: string;
}

export interface TimeSlotSuggestion {
  id: string;
  label: string;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  reason: string;
  recommended?: boolean;
}

export interface LocationSuggestion {
  id: string;
  name: string;
  reason: string;
  pros: string[];
  cons: string[];
}

export const courseOptions = [
  'Physics',
  'Chemistry',
  'Calculus III',
  'Computer Science',
  'English',
  'Biology',
];

export const locationSuggestions: LocationSuggestion[] = [
  {
    id: 'loc1',
    name: 'Main Library',
    reason: 'Best study spot based on your preferences',
    pros: ['Quiet environment', 'Fast WiFi', 'Power outlets'],
    cons: ['Can be crowded after 3 PM'],
  },
  {
    id: 'loc2',
    name: 'Science Hall Study Room',
    reason: 'Close to your next class',
    pros: ['Near labs', 'Whiteboards available'],
    cons: ['Limited seating', 'Closes at 8 PM'],
  },
  {
    id: 'loc3',
    name: 'Campus Coffee Shop',
    reason: 'Good for lighter study sessions',
    pros: ['Coffee available', 'Relaxed atmosphere'],
    cons: ['Background noise', 'No power outlets'],
  },
];

export function generateTimeSlots(estimatedHours: number): TimeSlotSuggestion[] {
  const endHour1 = 19 + Math.floor(estimatedHours);
  const endMin1 = (estimatedHours % 1) * 60;
  return [
    {
      id: 'ts1',
      label: 'Tonight',
      startHour: 19,
      startMin: 0,
      endHour: Math.min(endHour1, 23),
      endMin: endMin1,
      reason: 'Your best productivity time',
      recommended: true,
    },
    {
      id: 'ts2',
      label: 'Tomorrow',
      startHour: 15,
      startMin: 0,
      endHour: 15 + Math.floor(estimatedHours),
      endMin: endMin1,
      reason: 'Free block after CS Lab',
    },
    {
      id: 'ts3',
      label: 'Thursday',
      startHour: 13,
      startMin: 0,
      endHour: 13 + Math.floor(estimatedHours),
      endMin: endMin1,
      reason: 'No classes scheduled',
    },
  ];
}
