
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { 
  User, 
  Class, 
  Grade, 
  Attendance, 
  Announcement
} from '../../../server/src/schema';

interface StudentDashboardProps {
  user: User;
}

export function StudentDashboard({ user }: StudentDashboardProps) {
  const [classes, setClasses] = useState<Class[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Load student's classes
  const loadStudentClasses = useCallback(async () => {
    try {
      const result = await trpc.getStudentClasses.query({ studentId: user.id });
      setClasses(result);
    } catch (error) {
      console.error('Failed to load student classes:', error);
    }
  }, [user.id]);

  // Load student's grades
  const loadStudentGrades = useCallback(async () => {
    try {
      const result = await trpc.getGradesByStudent.query({ student_id: user.id });
      setGrades(result);
    } catch (error) {
      console.error('Failed to load student grades:', error);
    }
  }, [user.id]);

  // Load student's attendance
  const loadStudentAttendance = useCallback(async () => {
    try {
      const result = await trpc.getAttendanceByStudent.query({ student_id: user.id });
      setAttendance(result);
    } catch (error) {
      console.error('Failed to load student attendance:', error);
    }
  }, [user.id]);

  // Load announcements for the student
  const loadAnnouncements = useCallback(async () => {
    try {
      const result = await trpc.getAnnouncementsForUser.query({ 
        user_id: user.id, 
        role: user.role 
      });
      setAnnouncements(result);
    } catch (error) {
      console.error('Failed to load announcements:', error);
    }
  }, [user.id, user.role]);

  useEffect(() => {
    loadStudentClasses();
    loadStudentGrades();
    loadStudentAttendance();
    loadAnnouncements();
  }, [loadStudentClasses, loadStudentGrades, loadStudentAttendance, loadAnnouncements]);

  // Calculate grade statistics
  const publishedGrades = grades.filter((grade: Grade) => grade.status === 'published');
  const totalPoints = publishedGrades.reduce((sum: number, grade: Grade) => sum + grade.points_possible, 0);
  const earnedPoints = publishedGrades.reduce((sum: number, grade: Grade) => 
    sum + (grade.points_earned || 0), 0);
  const overallGPA = totalPoints > 0 ? (earnedPoints / totalPoints * 100) : 0;

  // Calculate attendance statistics
  const totalAttendance = attendance.length;
  const presentDays = attendance.filter((record: Attendance) => record.status === 'present').length;
  const attendanceRate = totalAttendance > 0 ? (presentDays / totalAttendance * 100) : 100;

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome, {user.first_name}!</h2>
        <p className="text-gray-600">Track your academic progress, grades, and important announcements</p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">📊 Overview</TabsTrigger>
          <TabsTrigger value="classes">📚 My Classes</TabsTrigger>
          <TabsTrigger value="grades">📝 Grades</TabsTrigger>
          <TabsTrigger value="attendance">📋 Attendance</TabsTrigger>
          <TabsTrigger value="announcements">📢 Announcements</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="space-y-6">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Your account details</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p><strong>Name:</strong> {user.first_name} {user.last_name}</p>
                    <p><strong>Email:</strong> {user.email}</p>
                    {user.phone && <p><strong>Phone:</strong> {user.phone}</p>}
                  </div>
                  <div>
                    {user.date_of_birth && (
                      <p><strong>Date of Birth:</strong> {user.date_of_birth.toLocaleDateString()}</p>
                    )}
                    {user.address && <p><strong>Address:</strong> {user.address}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Academic Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Enrolled Classes</CardTitle>
                  <Badge variant="secondary">{classes.length}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{classes.length}</div>
                  <div className="text-xs text-muted-foreground">
                    Current semester
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Overall Grade</CardTitle>
                  <Badge variant={overallGPA >= 90 ? "default" : overallGPA >= 80 ? "outline" : "destructive"}>
                    {overallGPA.toFixed(1)}%
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{overallGPA.toFixed(1)}%</div>
                  <div className="text-xs text-muted-foreground">
                    Based on {publishedGrades.length} assignments
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                  <Badge variant={attendanceRate >= 95 ? "default" : attendanceRate >= 85 ? "outline" : "destructive"}>
                    {attendanceRate.toFixed(1)}%
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{attendanceRate.toFixed(1)}%</div>
                  <div className="text-xs text-muted-foreground">
                    {presentDays} of {totalAttendance} days present
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Announcements</CardTitle>
                  <Badge variant="secondary">{announcements.length}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{announcements.length}</div>
                  <div className="text-xs text-muted-foreground">
                    Unread notifications
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="classes">
          <Card>
            <CardHeader>
              <CardTitle>My Classes</CardTitle>
              <CardDescription>Your current class enrollment</CardDescription>
            </CardHeader>
            <CardContent>
              {classes.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">You're not enrolled in any classes yet.</p>
                  <p className="text-sm text-gray-400">
                    Contact your academic advisor or administrator for class enrollment.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {classes.map((classItem: Class) => (
                    <div key={classItem.id} className="border p-4 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-lg">{classItem.name}</h3>
                          <p className="text-gray-600">Section {classItem.section}</p>
                          <div className="mt-2 space-y-1 text-sm text-gray-600">
                            <p><strong>Semester:</strong> {classItem.semester} {classItem.academic_year}</p>
                            {classItem.room && <p><strong>Room:</strong> {classItem.room}</p>}
                            {classItem.schedule && <p><strong>Schedule:</strong> {classItem.schedule}</p>}
                          </div>
                        </div>
                        <Badge variant={classItem.is_active ? "default" : "secondary"}>
                          {classItem.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grades">
          <Card>
            <CardHeader>
              <CardTitle>My Grades</CardTitle>
              <CardDescription>Your assignment grades and academic performance</CardDescription>
            </CardHeader>
            <CardContent>
              {publishedGrades.length === 0 ? (
                <p className="text-gray-500">No published grades yet.</p>
              ) : (
                <div className="space-y-4">
                  {publishedGrades.map((grade: Grade) => (
                    <div key={grade.id} className="border p-4 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-semibold">{grade.assignment_name}</h4>
                          <p className="text-sm text-gray-600">Class ID: {grade.class_id}</p>
                          {grade.comments && (
                            <p className="text-sm text-gray-500 mt-2 italic">"{grade.comments}"</p>
                          )}
                          <p className="text-xs text-gray-400 mt-2">
                            Graded: {grade.graded_at?.toLocaleDateString() || 'Not specified'}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-lg">
                            {grade.points_earned !== null ? grade.points_earned : '—'}/{grade.points_possible}
                          </div>
                          {grade.grade_percentage !== null && (
                            <div className="text-sm text-gray-600">{grade.grade_percentage.toFixed(1)}%</div>
                          )}
                          {grade.letter_grade && (
                            <Badge variant="outline" className="mt-1">
                              {grade.letter_grade}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle>My Attendance</CardTitle>
              <CardDescription>Your attendance record for all classes</CardDescription>
            </CardHeader>
            <CardContent>
              {attendance.length === 0 ? (
                <p className="text-gray-500">No attendance records yet.</p>
              ) : (
                <div className="space-y-4">
                  {attendance.map((record: Attendance) => (
                    <div key={record.id} className="border p-4 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">Class ID: {record.class_id}</p>
                          <p className="text-sm text-gray-600">
                            {record.date.toLocaleDateString()}
                          </p>
                          {record.notes && (
                            <p className="text-sm text-gray-500 mt-1">Note: {record.notes}</p>
                          )}
                        </div>
                        <Badge 
                          variant={
                            record.status === 'present' ? 'default' : 
                            record.status === 'late' ? 'outline' : 
                            record.status === 'excused' ? 'secondary' :
                            'destructive'
                          }
                        >
                          {record.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="announcements">
          <Card>
            <CardHeader>
              <CardTitle>Announcements</CardTitle>
              <CardDescription>Important updates from your teachers and administration</CardDescription>
            </CardHeader>
            <CardContent>
              {announcements.length === 0 ? (
                <p className="text-gray-500">No announcements at this time.</p>
              ) : (
                <div className="space-y-4">
                  {announcements.map((announcement: Announcement) => (
                    <div key={announcement.id} className="border p-4 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold">{announcement.title}</h4>
                        <Badge variant="outline">
                          {announcement.target_audience}
                        </Badge>
                      </div>
                      <p className="text-gray-600 mb-3">{announcement.content}</p>
                      <div className="text-xs text-gray-400">
                        Posted: {announcement.created_at.toLocaleDateString()}
                        {announcement.expire_date && (
                          <> | Expires: {announcement.expire_date.toLocaleDateString()}</>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
