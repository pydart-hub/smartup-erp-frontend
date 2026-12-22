export const MAX_BATCH_CAPACITY = 60;

export const STUDENT_STATUSES = ["Active", "Completed", "Drop-out", "Discontinued"] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export const DISCONTINUATION_REASONS = [
  "Fee Default",
  "Relocation",
  "Personal Reasons",
  "Health Issues",
  "Transfer to Other School",
  "Other",
] as const;
export type DiscontinuationReason = (typeof DISCONTINUATION_REASONS)[number];

export const CLASS_LEVELS = ["8", "9", "10", "11", "12"] as const;

export const BATCH_NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

export const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Not Enrolled"] as const;

export const PAYMENT_MODES = ["Cash", "Bank Transfer", "UPI", "Cheque", "Razorpay"] as const;

export const INSTALMENT_DUE_DATES = {
  quarterly: [
    { month: 6, day: 15 },
    { month: 8, day: 15 },
    { month: 11, day: 15 },
    { month: 2, day: 15 },
  ],
  inst5: [
    { month: 9, day: 15 },
    { month: 10, day: 15 },
    { month: 11, day: 15 },
    { month: 0, day: 15 },
    { month: 1, day: 15 },
  ],
  inst6: [
    { month: 6, day: 15 },
    { month: 7, day: 15 },
    { month: 8, day: 15 },
    { month: 9, day: 15 },
    { month: 10, day: 15 },
    { month: 11, day: 15 },
  ],
  inst8: [
    { month: 6, day: 15 },
    { month: 7, day: 15 },
    { month: 8, day: 15 },
    { month: 9, day: 15 },
    { month: 10, day: 15 },
    { month: 11, day: 15 },
    { month: 0, day: 15 },
    { month: 1, day: 15 },
  ],
} as const;

export const PAYMENT_OPTION_LABELS: Record<string, string> = {
  "1": "One-Time Payment",
  "2": "2 Monthly Instalments",
  "3": "3 Monthly Instalments",
  "4": "Quarterly",
  "5": "5 Monthly Instalments",
  "6": "Bi-Monthly (6 Instalments)",
  "8": "Monthly (8 Instalments)",
};

export const ROLES = {
  GENERAL_MANAGER: "General Manager",
  CURRICULUM_DEPT: "Curriculum Dept",
  ACADEMIC_PLANNING: "Academic Planning Dept",
  BRANCH_MANAGER: "Branch Manager",
  MENTOR: "Mentor",
  BATCH_COORDINATOR: "Batch Coordinator",
  TEACHER: "Teacher",
  ADMIN: "Administrator",
  HR_MANAGER: "HR Manager",
  SALES_USER: "Sales User",
} as const;

export const ROLE_DASHBOARD_MAP: Record<string, string> = {
  Director: "/dashboard/director",
  Management: "/dashboard/director",
  "Curriculum Dept": "/dashboard/curriculum-dept",
  "Academic Planning Dept": "/dashboard/academic-planning",
  "General Manager": "/dashboard/general-manager",
  "Branch Manager": "/dashboard/branch-manager",
  Mentor: "/dashboard/mentor",
  "Batch Coordinator": "/dashboard/batch-coordinator",
  Teacher: "/dashboard/teacher",
  Administrator: "/dashboard/admin",
  "HR Manager": "/dashboard/hr-manager",
  "Class Incharge": "/dashboard/class-incharge",
  Instructor: "/dashboard/instructor",
  "Sales User": "/dashboard/sales-user",
  Parent: "/dashboard/parent",
  "Content Admin": "/dashboard/content-admin",
};

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  emoji: string;
  badge?: string;
  children?: NavItem[];
}

export const ACADEMIC_PLANNING_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/academic-planning", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/academic-planning/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Academic Performance", href: "/dashboard/academic-planning/academic-performance", icon: "TrendingUp", emoji: "📈" },
  { label: "Portion Completion", href: "/dashboard/academic-planning/portion-completion", icon: "BookOpen", emoji: "📖" },
  { label: "Course Schedule", href: "/dashboard/academic-planning/course-schedule", icon: "CalendarDays", emoji: "📅" },
  { label: "Batches", href: "/dashboard/academic-planning/batches", icon: "Users", emoji: "👥" },
];

export const CURRICULUM_DEPT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/curriculum-dept", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/curriculum-dept/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Marks Entry", href: "/dashboard/curriculum-dept/marks-entry", icon: "Edit3", emoji: "📝" },
  { label: "Class Performance", href: "/dashboard/curriculum-dept/class-performance", icon: "Users", emoji: "👥" },
  {
    label: "CWC Corner",
    href: "/dashboard/curriculum-dept/cwc-corner",
    icon: "Award",
    emoji: "🎯",
    children: [
      { label: "Branch Wise Ranking", href: "/dashboard/curriculum-dept/cwc-corner/branch-ranking", icon: "School", emoji: "🏫" },
      { label: "Subject Wise Ranking", href: "/dashboard/curriculum-dept/cwc-corner/subject-ranking", icon: "BookOpen", emoji: "📚" },
      { label: "SmartUp Ranking", href: "/dashboard/curriculum-dept/cwc-corner/smartup-ranking", icon: "Trophy", emoji: "🏆" },
      { label: "Instructor Leaderboard", href: "/dashboard/curriculum-dept/cwc-corner/instructor-ranking", icon: "Users", emoji: "👥" },
    ],
  },
  {
    label: "Exam Corner",
    href: "/dashboard/curriculum-dept/exam-corner",
    icon: "GraduationCap",
    emoji: "📝",
    children: [
      { label: "Branch Wise Ranking", href: "/dashboard/curriculum-dept/exam-corner/branch-ranking", icon: "School", emoji: "🏫" },
      { label: "Subject Wise Ranking", href: "/dashboard/curriculum-dept/exam-corner/subject-ranking", icon: "BookOpen", emoji: "📚" },
      { label: "SmartUp Ranking", href: "/dashboard/curriculum-dept/exam-corner/smartup-ranking", icon: "Trophy", emoji: "🏆" },
    ],
  },
  { label: "Teacher Ranking", href: "/dashboard/curriculum-dept/subject-performance", icon: "BookOpen", emoji: "📖" },
  { label: "Teacher Reviews", href: "/dashboard/curriculum-dept/instructor-reviews", icon: "Star", emoji: "⭐" },
  { label: "Branch Wise Performance", href: "/dashboard/curriculum-dept/consolidated-dashboard", icon: "FileBarChart", emoji: "📈" },
  { label: "Consolidated Report", href: "/dashboard/curriculum-dept/consolidated-report", icon: "Award", emoji: "🎖️" },
];

export const BRANCH_MANAGER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/branch-manager", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/branch-manager/punch", icon: "LogIn", emoji: "🕒" },
  {
    label: "Crash Course",
    href: "/dashboard/branch-manager/crash-course",
    icon: "Zap",
    emoji: "⚡",
    children: [
      { label: "Overview & Batches", href: "/dashboard/branch-manager/crash-course", icon: "Zap", emoji: "⚡" },
      { label: "New Admission", href: "/dashboard/branch-manager/admit-crash-course", icon: "UserPlus", emoji: "🎓" },
    ],
  },
  { label: "Daily Checklists", href: "/dashboard/branch-manager/checklists", icon: "ClipboardCheck", emoji: "📋" },
  { label: "My Assignments", href: "/dashboard/branch-manager/my-assignments", icon: "ClipboardList", emoji: "🗂️" },
  {
    label: "Admissions",
    href: "/dashboard/branch-manager/admissions",
    icon: "UserPlus",
    emoji: "🎓",
    children: [
      { label: "New Student Admission", href: "/dashboard/branch-manager/admissions/new", icon: "UserPlus", emoji: "🎓" },
      { label: "Sales Admission Entries", href: "/dashboard/branch-manager/admissions/sales-entries", icon: "ClipboardList", emoji: "📝" },
    ],
  },
  {
    label: "Students",
    href: "/dashboard/branch-manager/students",
    icon: "GraduationCap",
    emoji: "👨‍🎓",
    children: [
      { label: "Classes", href: "/dashboard/branch-manager/classes", icon: "School", emoji: "🏫" },
      { label: "Batches", href: "/dashboard/branch-manager/batches", icon: "Users", emoji: "👥" },
    ],
  },
  {
    label: "Branch Performance",
    href: "/dashboard/branch-manager/branch-performance",
    icon: "LineChart",
    emoji: "📈",
    children: [
      { label: "Class Performance", href: "/dashboard/branch-manager/class-performance", icon: "BarChart3", emoji: "📊" },
      { label: "Subject Performance", href: "/dashboard/branch-manager/subject-performance", icon: "BookOpen", emoji: "📖" },
    ],
  },
  {
    label: "Attendance",
    href: "/dashboard/branch-manager/attendance",
    icon: "ClipboardCheck",
    emoji: "✅",
    children: [
      { label: "Students", href: "/dashboard/branch-manager/attendance/students", icon: "GraduationCap", emoji: "👨‍🎓" },
      { label: "Staff", href: "/dashboard/branch-manager/attendance/staff", icon: "Briefcase", emoji: "💼" },
      { label: "Staff Report", href: "/dashboard/branch-manager/attendance/staff/report", icon: "FileSpreadsheet", emoji: "📊" },
    ],
  },
  { label: "Course Schedule", href: "/dashboard/branch-manager/course-schedule", icon: "CalendarDays", emoji: "📅" },
  { label: "Teachers", href: "/dashboard/branch-manager/teachers", icon: "UserCheck", emoji: "👨‍🏫" },
  { label: "Fees", href: "/dashboard/branch-manager/fees", icon: "IndianRupee", emoji: "💰" },
  {
    label: "Exams",
    href: "/dashboard/branch-manager/exams",
    icon: "ClipboardList",
    emoji: "📝",
    children: [
      { label: "Regular Exam", href: "/dashboard/branch-manager/exams/regular", icon: "FileText", emoji: "📝" },
      { label: "Level Exam", href: "/dashboard/branch-manager/level-exams", icon: "BookOpen", emoji: "📘" },
      { label: "Diagnosis Exam", href: "/dashboard/branch-manager/diagnosis-exams", icon: "Microscope", emoji: "🔬" },
    ],
  },
  {
    label: "Academics",
    href: "/dashboard/branch-manager/academics",
    icon: "BarChart3",
    emoji: "📈",
    children: [
      { label: "Attendance Report", href: "/dashboard/branch-manager/attendance/report", icon: "ClipboardCheck", emoji: "✅" },
      { label: "Exam Analytics", href: "/dashboard/branch-manager/exams/analytics", icon: "Trophy", emoji: "🏆" },
      { label: "Level Exam", href: "/dashboard/branch-manager/level-exams", icon: "BookOpen", emoji: "📘" },
      { label: "Student Performance", href: "/dashboard/branch-manager/student-performance", icon: "TrendingUp", emoji: "📊" },
    ],
  },
  { label: "Portion Completion", href: "/dashboard/branch-manager/portion-completion", icon: "CheckCircle2", emoji: "🎯" },
  { label: "Topic Coverage", href: "/dashboard/branch-manager/topic-coverage", icon: "BookOpen", emoji: "📖" },
  {
    label: "Mentors",
    href: "/dashboard/branch-manager/mentors",
    icon: "Users",
    emoji: "🤝",
    children: [
      { label: "Dashboard & Creation", href: "/dashboard/branch-manager/mentors/dashboard", icon: "LayoutDashboard", emoji: "📊" },
      { label: "Student Assignment", href: "/dashboard/branch-manager/mentors/assign", icon: "UserCheck", emoji: "🧭" },
      { label: "Student Feedback", href: "/dashboard/branch-manager/mentors/feedback", icon: "ClipboardList", emoji: "📝" },
    ],
  },
  { label: "Complaints", href: "/dashboard/branch-manager/complaints", icon: "MessageSquareWarning", emoji: "⚠️" },
  { label: "Instructor Reviews", href: "/dashboard/branch-manager/instructor-reviews", icon: "Star", emoji: "⭐" },
  { label: "Transfers", href: "/dashboard/branch-manager/transfers", icon: "ArrowRightLeft", emoji: "🔄" },
];

export const DIRECTOR_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/director", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/director/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Geofence Setup", href: "/dashboard/director/geofence", icon: "MapPin", emoji: "📍" },
  { label: "Crash Course", href: "/dashboard/director/crash-course", icon: "Zap", emoji: "⚡" },
  { label: "Branch Monitoring", href: "/dashboard/director/branch-monitoring", icon: "Target", emoji: "🎯" },
  { label: "Branch Checklists", href: "/dashboard/director/branch-checklists", icon: "ClipboardCheck", emoji: "📋" },
  {
    label: "Students",
    href: "/dashboard/director/students",
    icon: "GraduationCap",
    emoji: "👨‍🎓",
    children: [
      { label: "Batches", href: "/dashboard/director/batches", icon: "Users", emoji: "👥" },
    ],
  },
  { label: "Teacher Profiles", href: "/dashboard/director/teachers", icon: "UserCheck", emoji: "👨‍🏫" },
  {
    label: "Attendance",
    href: "/dashboard/director/attendance",
    icon: "ClipboardCheck",
    emoji: "✅",
    children: [
      { label: "Students", href: "/dashboard/director/attendance/students", icon: "GraduationCap", emoji: "👨‍🎓" },
      { label: "Staff", href: "/dashboard/director/attendance/staff", icon: "Briefcase", emoji: "💼" },
    ],
  },
  { label: "Actions Needed", href: "/dashboard/director/actions-needed", icon: "MessageSquareWarning", emoji: "⚠️" },
  { label: "Course Schedule", href: "/dashboard/director/course-schedule", icon: "CalendarDays", emoji: "📅" },
  { label: "Portion Completion", href: "/dashboard/director/portion-completion", icon: "BookOpen", emoji: "📖" },
  { label: "Fees", href: "/dashboard/director/fees", icon: "IndianRupee", emoji: "💰" },
  { label: "Fee Follow-Up", href: "/dashboard/director/fee-followup", icon: "Phone", emoji: "📞" },
  {
    label: "Accounts",
    href: "/dashboard/director/accounts",
    icon: "Coins",
    emoji: "🪙",
    children: [
      { label: "Daily", href: "/dashboard/director/accounts/daily", icon: "CalendarRange", emoji: "📅" },
      { label: "Collection", href: "/dashboard/director/accounts/collection", icon: "Landmark", emoji: "🏦" },
      { label: "Expense", href: "/dashboard/director/accounts/expense", icon: "Receipt", emoji: "🧾" },
      { label: "Budget", href: "/dashboard/director/accounts/budget", icon: "Target", emoji: "🎯" },
    ],
  },
  {
    label: "Exams",
    href: "/dashboard/director/exams",
    icon: "ClipboardList",
    emoji: "📝",
    children: [
      { label: "Regular Exam", href: "/dashboard/director/exams/regular", icon: "FileText", emoji: "📝" },
      { label: "Level Exam", href: "/dashboard/director/level-exams", icon: "BookOpen", emoji: "📘" },
      { label: "Diagnosis Exam", href: "/dashboard/director/diagnosis-exams", icon: "Microscope", emoji: "🔬" },
      { label: "CWC Corner", href: "/dashboard/director/exams/cwc", icon: "Coffee", emoji: "☕" },
    ],
  },
  {
    label: "Academics",
    href: "/dashboard/director/academics",
    icon: "BarChart3",
    emoji: "📈",
    children: [
      { label: "Academic Performance", href: "/dashboard/director/academic-performance", icon: "TrendingUp", emoji: "📊" },
      { label: "Overview", href: "/dashboard/director/academics/overview", icon: "BarChart3", emoji: "📈" },
      { label: "Attendance", href: "/dashboard/director/academics/attendance", icon: "ClipboardCheck", emoji: "✅" },
      { label: "Exams", href: "/dashboard/director/academics/exams", icon: "ClipboardList", emoji: "📝" },
      { label: "Course Schedule", href: "/dashboard/director/academics/course-schedule", icon: "CalendarDays", emoji: "📅" },
      { label: "Instructors", href: "/dashboard/director/academics/instructors", icon: "UserCheck", emoji: "👨‍🏫" },
      { label: "Topic Coverage", href: "/dashboard/director/academics/topic-coverage", icon: "BookOpen", emoji: "📖" },
      { label: "Alumni Connect", href: "/dashboard/director/alumni", icon: "Users", emoji: "🎓" },
      { label: "A+ Cabinet", href: "/dashboard/director/academics/students", icon: "GraduationCap", emoji: "🏆" },
    ],
  },
  { label: "Leaderboard", href: "/dashboard/director/leaderboard", icon: "Trophy", emoji: "🏆" },
  { label: "Work Assignments", href: "/dashboard/director/work-assignments", icon: "ClipboardList", emoji: "🗂️" },
  { label: "Reports", href: "/dashboard/director/reports", icon: "FileBarChart", emoji: "📈" },
  { label: "Instructor Reviews", href: "/dashboard/director/instructor-reviews", icon: "Star", emoji: "⭐" },
  { label: "Mentor Feedback", href: "/dashboard/director/mentor-feedback", icon: "ClipboardList", emoji: "📞" },
  { label: "Complaints", href: "/dashboard/director/complaints", icon: "MessageSquareWarning", emoji: "⚠️" },
  { label: "Transfers", href: "/dashboard/branch-manager/transfers", icon: "ArrowRightLeft", emoji: "🔄" },
];

export const CLASS_INCHARGE_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/class-incharge", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/class-incharge/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Daily Checklist", href: "/dashboard/class-incharge/checklist", icon: "ClipboardList", emoji: "📋" },
  { label: "Attendance", href: "/dashboard/class-incharge/attendance", icon: "ClipboardCheck", emoji: "✅" },
  { label: "Absent Details", href: "/dashboard/class-incharge/absent", icon: "UserX", emoji: "🚫" },
  { label: "Exams", href: "/dashboard/class-incharge/exams", icon: "ClipboardList", emoji: "📝" },
  { label: "Portion Completion", href: "/dashboard/class-incharge/portion-completion", icon: "CheckCircle2", emoji: "🎯" },
  { label: "Students", href: "/dashboard/class-incharge/students", icon: "GraduationCap", emoji: "👨‍🎓" },
];

export const INSTRUCTOR_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/instructor", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/instructor/punch", icon: "LogIn", emoji: "🕒" },
  { label: "My Assignments", href: "/dashboard/instructor/my-assignments", icon: "ClipboardList", emoji: "🗂️" },
  { label: "My Batches", href: "/dashboard/instructor/batches", icon: "Users", emoji: "👥" },
  { label: "Students", href: "/dashboard/instructor/students", icon: "GraduationCap", emoji: "👨‍🎓" },
  { label: "Attendance", href: "/dashboard/instructor/attendance", icon: "ClipboardCheck", emoji: "✅" },
  { label: "Exams", href: "/dashboard/instructor/exams", icon: "ClipboardList", emoji: "📝" },
  { label: "Topic Coverage", href: "/dashboard/instructor/topic-coverage", icon: "BookOpen", emoji: "📖" },
  { label: "My Performance", href: "/dashboard/instructor/my-performance", icon: "TrendingUp", emoji: "📈" },
  { label: "Course Schedule", href: "/dashboard/instructor/course-schedule", icon: "CalendarDays", emoji: "📅" },
];

export const PARENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/parent", icon: "LayoutDashboard", emoji: "📊" },
  { label: "Children", href: "/dashboard/parent/children", icon: "Baby", emoji: "👶" },
  { label: "Diagnosis Exam", href: "/exam-site", icon: "ClipboardList", emoji: "📝" },
  { label: "Learning Hub", href: "/dashboard/parent/learning-hub", icon: "BookOpen", emoji: "✨" },
  { label: "Attendance", href: "/dashboard/parent/attendance", icon: "ClipboardCheck", emoji: "✅" },
  { label: "Schedule", href: "/dashboard/parent/schedule", icon: "CalendarDays", emoji: "📅" },
  { label: "Performance", href: "/dashboard/parent/performance", icon: "Trophy", emoji: "🏆" },
  { label: "Consolidated Report", href: "/dashboard/parent/consolidated-report", icon: "FileText", emoji: "📋" },
  { label: "Fees", href: "/dashboard/parent/fees", icon: "IndianRupee", emoji: "💰" },
  { label: "Teacher Feedback", href: "/dashboard/parent/instructor-reviews", icon: "Star", emoji: "⭐" },
  { label: "Complaints", href: "/dashboard/parent/complaints", icon: "MessageSquareWarning", emoji: "⚠️" },
];

export const HR_MANAGER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/hr-manager", icon: "LayoutDashboard", emoji: "📊" },
  { label: "Geofence Setup", href: "/dashboard/hr-manager/geofence", icon: "MapPin", emoji: "📍" },
  { label: "My Punch In/Out", href: "/dashboard/hr-manager/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Report", href: "/dashboard/hr-manager/report", icon: "FileBarChart", emoji: "📈" },
];

export const SALES_USER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/sales-user", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/sales-user/punch", icon: "LogIn", emoji: "🕒" },
  {
    label: "Crash Course",
    href: "/dashboard/sales-user/crash-course",
    icon: "Zap",
    emoji: "⚡",
    children: [
      { label: "Overview & Batches", href: "/dashboard/sales-user/crash-course", icon: "Zap", emoji: "⚡" },
      { label: "New Admission", href: "/dashboard/sales-user/admit-crash-course", icon: "UserPlus", emoji: "🎓" },
    ],
  },
  {
    label: "Admissions",
    href: "/dashboard/sales-user/admissions-entry",
    icon: "UserPlus",
    emoji: "🎓",
    children: [
      { label: "New Student Admission", href: "/dashboard/sales-user/new-admission", icon: "UserPlus", emoji: "🎓" },
      { label: "Sales Admission Entries", href: "/dashboard/sales-user/admissions-entry", icon: "ClipboardList", emoji: "📝" },
    ],
  },
  { label: "Students", href: "/dashboard/sales-user/students", icon: "GraduationCap", emoji: "👨‍🎓" },
  { label: "Discontinued", href: "/dashboard/sales-user/discontinued", icon: "UserX", emoji: "❌" },
  { label: "Fee Overdue", href: "/dashboard/sales-user/fees/overdue", icon: "CalendarClock", emoji: "⏰" },
  { label: "Overdue Paid", href: "/dashboard/sales-user/fees/overdue-paid", icon: "CalendarCheck2", emoji: "✅" },
  { label: "Follow-Up", href: "/dashboard/sales-user/followup", icon: "Phone", emoji: "📞" },
];

export const GENERAL_MANAGER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/general-manager", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/general-manager/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Crash Course", href: "/dashboard/director/crash-course", icon: "Zap", emoji: "⚡" },
  { label: "Branch Checklists", href: "/dashboard/general-manager/branch-checklists", icon: "ClipboardCheck", emoji: "📋" },
  { label: "Leaderboard", href: "/dashboard/general-manager/leaderboard", icon: "Trophy", emoji: "🏆" },
  { label: "Work Assignments", href: "/dashboard/general-manager/work-assignments", icon: "ClipboardList", emoji: "🗂️" },
  {
    label: "Students",
    href: "/dashboard/general-manager/students",
    icon: "GraduationCap",
    emoji: "👨‍🎓",
    children: [
      { label: "Batches", href: "/dashboard/general-manager/batches", icon: "Users", emoji: "👥" },
    ],
  },
  { label: "Learning Hub", href: "/dashboard/general-manager/learning-hub", icon: "BookOpen", emoji: "✨" },
  {
    label: "Academics",
    href: "/dashboard/general-manager/academics",
    icon: "BarChart3",
    emoji: "📈",
    children: [
      { label: "Academic Performance", href: "/dashboard/general-manager/academic-performance", icon: "TrendingUp", emoji: "📊" },
      { label: "Overview", href: "/dashboard/general-manager/academics", icon: "BarChart3", emoji: "📈" },
    ],
  },
  { label: "Attendance", href: "/dashboard/general-manager/attendance", icon: "ClipboardCheck", emoji: "✅" },
  { label: "Actions Needed", href: "/dashboard/general-manager/actions-needed", icon: "MessageSquareWarning", emoji: "⚠️" },
  {
    label: "Exams",
    href: "/dashboard/general-manager/exams",
    icon: "ClipboardList",
    emoji: "📝",
    children: [
      { label: "Regular Exam", href: "/dashboard/general-manager/exams/regular", icon: "FileText", emoji: "📝" },
      { label: "Level Exam", href: "/dashboard/general-manager/level-exams", icon: "BookOpen", emoji: "📘" },
      { label: "Diagnosis Exam", href: "/dashboard/general-manager/diagnosis-exams", icon: "Microscope", emoji: "🔬" },
      { label: "CWC Corner", href: "/dashboard/general-manager/exams/cwc", icon: "Coffee", emoji: "☕" },
    ],
  },
  { label: "Course Schedule", href: "/dashboard/general-manager/course-schedule", icon: "CalendarDays", emoji: "📅" },
  { label: "Instructors", href: "/dashboard/general-manager/instructors", icon: "UserCheck", emoji: "👨‍🏫" },
  { label: "Instructor Reviews", href: "/dashboard/general-manager/instructor-reviews", icon: "Star", emoji: "⭐" },
  { label: "Topic Coverage", href: "/dashboard/general-manager/topic-coverage", icon: "BookOpen", emoji: "📖" },
  { label: "Reports", href: "/dashboard/general-manager/reports", icon: "FileBarChart", emoji: "📈" },
  { label: "Mentor Feedback", href: "/dashboard/general-manager/mentor-feedback", icon: "ClipboardList", emoji: "📞" },
];

export const MENTOR_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/mentor", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/mentor/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Assigned Students", href: "/dashboard/mentor/students", icon: "GraduationCap", emoji: "👨‍🎓" },
  { label: "Feedback Logs", href: "/dashboard/mentor/feedback", icon: "ClipboardList", emoji: "📝" },
];

export const CONTENT_ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard/content-admin", icon: "LayoutDashboard", emoji: "📊" },
  { label: "My Punch In/Out", href: "/dashboard/content-admin/punch", icon: "LogIn", emoji: "🕒" },
  { label: "Video Classes", href: "/dashboard/content-admin/video-classes", icon: "Video", emoji: "🎬" },
  { label: "Study Materials", href: "/dashboard/content-admin/study-materials", icon: "BookOpen", emoji: "📚" },
];

export const SALES_USER_BRANCH_MAP: Record<string, string[]> = {
  "farijabasheer11@gmail.com": ["Smart Up Eraveli", "Smart Up Fortkochi", "Smart Up Kadavanthara"],
  "saniya.smartup@gmail.com": ["Smart Up Thopumpadi", "Smart Up Palluruthy", "Smart Up Vennala"],
  "sneha.smartup@gmail.com": ["Smart Up Moolamkuzhi", "Smart Up Chullickal", "Smart Up Edappally"],
};

export function getSalesUserBranches(email?: string): string[] {
  if (!email) return [];
  return SALES_USER_BRANCH_MAP[email.toLowerCase().trim()] || [];
}

export function getCanonicalBranchName(name: any): string {
  if (typeof name !== "string") {
    return "Unknown Branch";
  }
  const clean = name.replace(/[\s\-_]/g, "").toLowerCase();
  switch (clean) {
    case "smartupkadavanthara": return "Smart Up Kadavanthara";
    case "smartupedappally": return "Smart Up Edappally";
    case "smartupvennala": return "Smart Up Vennala";
    case "smartuperaveli": return "Smart Up Eraveli";
    case "smartupfortkochi": return "Smart Up Fortkochi";
    case "smartupchullickal":
    case "smartupchullikal": return "Smart Up Chullickal";
    case "smartuppalluruthy": return "Smart Up Palluruthy";
    case "smartupthopumpadi":
    case "smartupthoppumpady": return "Smart Up Thopumpadi";
    case "smartupmoolamkuzhi": return "Smart Up Moolamkuzhi";
    case "smartuponline":
    case "online": return "Smart Up Online";
    default: return name.trim();
  }
}

export function getBranchSearchKeywords(name: any): string[] {
  if (typeof name !== "string") {
    return [];
  }
  const clean = name.replace(/[\s\-_]/g, "").toLowerCase();
  if (clean.includes("kadavanthara")) return ["Kadavanthara"];
  if (clean.includes("edappally")) return ["Edappally"];
  if (clean.includes("vennala")) return ["Vennala"];
  if (clean.includes("eraveli")) return ["Eraveli"];
  if (clean.includes("fortkochi") || clean.includes("fort")) return ["Fortkochi", "Fort Kochi", "Fort"];
  if (clean.includes("chullickal") || clean.includes("chullikal")) return ["Chullickal", "Chullikal"];
  if (clean.includes("palluruthy")) return ["Palluruthy"];
  if (clean.includes("thopumpadi") || clean.includes("thoppumpady")) return ["Thopumpadi", "Thoppumpady"];
  if (clean.includes("moolamkuzhi")) return ["Moolamkuzhi"];
  if (clean.includes("online")) return ["Online", "Smart Up Online", "Smartup Online"];
  return [name.trim()];
}

export function getPublicAppUrl(): string {
  let url = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL || "https://smartuplearning.net";
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = `https://${url}`;
  }
  // Meta WhatsApp and external customer emails must never send localhost links
  if (url.includes("localhost") || url.includes("127.0.0.1")) {
    return "https://smartuplearning.net";
  }
  return url.replace(/\/+$/, "");
}
