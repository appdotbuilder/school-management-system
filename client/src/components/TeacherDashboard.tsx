
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { trpc } from '@/utils/trpc';
import type { 
  User, 
  Class, 
  Grade, 
  Attendance, 
  Announcement,
  CreateGradeInput,
  CreateAttendanceInput,
  CreateAnnouncementInput,
  AttendanceStatus,
  GradeStatus
} from '../../../server/src/schema';

interface TeacherDashboardProps {
  user: User;
}

export function TeacherDashboard({ user }: TeacherDashboardProps) {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [students, setStudents] = useState<User[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [gradeForm, setGradeForm] = useState<CreateGradeInput>({
    student_id: 0,
    class_id: 0,
    assignment_name: '',
    points_earned: null,
    points_possible: 100,
    grade_percentage: null,
    letter_grade: null,
    status: 'draft',
    comments: null
  });

  const [attendanceForm, setAttendanceForm] = useState<CreateAttendanceInput>({
    student_id: 0,
    class_id: 0,
    date: new Date(),
    status: 'present',
    notes: null
  });

  const [announcementForm, setAnnouncementForm] = useState<CreateAnnouncementInput>({
    title: '',
    content: '',
    target_audience: 'students',
    class_id: null,
    is_published: true,
    publish_date: null,
    expire_date: null
  });

  // Load teacher's classes
  const loadTeacherClasses = useCallback(async () => {
    try {
      const result = await trpc.getTeacherClasses.query({ teacherId: user.id });
      setClasses(result);
      if (result.length > 0 && !selectedClass) {
        setSelectedClass(result[0]);
      }
    } catch (error) {
      console.error('Failed to load teacher classes:', error);
    }
  }, [user.id, selectedClass]);

  // Load class students (would need enrollment data)
  const loadClassStudents = useCallback(async (classId: number) => {
    try {
      await trpc.getEnrollmentsByClass.query({ classId });
      // In a real implementation, this would get student details from enrollments
      // For now, we'll use a placeholder
      setStudents([]);
    } catch (error) {
      console.error('Failed to load class students:', error);
    }
  }, []);

  // Load announcements for the teacher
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
    loadTeacherClasses();
    loadAnnouncements();
  }, [loadTeacherClasses, loadAnnouncements]);

  useEffect(() => {
    if (selectedClass) {
      loadClassStudents(selectedClass.id);
    }
  }, [selectedClass, loadClassStudents]);

  // Create handlers
  const handleCreateGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    
    setIsLoading(true);
    try {
      const result = await trpc.createGrade.mutate({
        ...gradeForm,
        class_id: selectedClass.id,
        gradedBy: user.id
      });
      setGrades((prev: Grade[]) => [...prev, result]);
      setGradeForm({
        student_id: 0,
        class_id: 0,
        assignment_name: '',
        points_earned: null,
        points_possible: 100,
        grade_percentage: null,
        letter_grade: null,
        status: 'draft',
        comments: null
      });
    } catch (error) {
      console.error('Failed to create grade:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    
    setIsLoading(true);
    try {
      const result = await trpc.createAttendance.mutate({
        ...attendanceForm,
        class_id: selectedClass.id,
        recordedBy: user.id
      });
      setAttendance((prev: Attendance[]) => [...prev, result]);
      setAttendanceForm({
        student_id: 0,
        class_id: 0,
        date: new Date(),
        status: 'present',
        notes: null
      });
    } catch (error) {
      console.error('Failed to record attendance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await trpc.createAnnouncement.mutate({
        ...announcementForm,
        class_id: selectedClass?.id || null,
        authorId: user.id
      });
      setAnnouncementForm({
        title: '',
        content: '',
        target_audience: 'students',
        class_id: null,
        is_published: true,
        publish_date: null,
        expire_date: null
      });
      loadAnnouncements();
    } catch (error) {
      console.error('Failed to create announcement:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Teacher Dashboard</h2>
        <p className="text-gray-600">Welcome, {user.first_name}! Manage your classes, grades, and attendance</p>
      </div>

      {classes.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No Classes Assigned</CardTitle>
            <CardDescription>
              You don't have any classes assigned yet. Please contact an administrator to get assigned to classes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500">
              Once you're assigned to classes, you'll be able to:
            </p>
            <ul className="list-disc list-inside mt-3 space-y-1 text-gray-600">
              <li>Manage student grades and assignments</li>
              <li>Record daily attendance</li>
              <li>Post announcements to your students</li>
              <li>View class rosters and student information</li>
            </ul>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Class Selection */}
          <div className="mb-6">
            <Label htmlFor="class-select">Select Class</Label>
            <Select 
              value={selectedClass?.id.toString() || 'no-class'} 
              onValueChange={(value: string) => {
                if (value !== 'no-class') {
                  const classItem = classes.find((c: Class) => c.id.toString() === value);
                  setSelectedClass(classItem || null);
                }
              }}
            >
              <SelectTrigger className="w-full max-w-md">
                <SelectValue placeholder="Select a class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((classItem: Class) => (
                  <SelectItem key={classItem.id} value={classItem.id.toString()}>
                    {classItem.name} - Section {classItem.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="overview">📊 Overview</TabsTrigger>
              <TabsTrigger value="students">👥 Students</TabsTrigger>
              <TabsTrigger value="grades">📝 Grades</TabsTrigger>
              <TabsTrigger value="attendance">📋 Attendance</TabsTrigger>
              <TabsTrigger value="announcements">📢 Announcements</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              {selectedClass ? (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>{selectedClass.name}</CardTitle>
                      <CardDescription>Section {selectedClass.section}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p><strong>Semester:</strong> {selectedClass.semester} {selectedClass.academic_year}</p>
                          {selectedClass.room && <p><strong>Room:</strong> {selectedClass.room}</p>}
                          {selectedClass.schedule && <p><strong>Schedule:</strong> {selectedClass.schedule}</p>}
                        </div>
                        <div>
                          {selectedClass.max_students && (
                            <p><strong>Max Students:</strong> {selectedClass.max_students}</p>
                          )}
                          <Badge variant={selectedClass.is_active ? "default" : "secondary"}>
                            {selectedClass.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Enrolled Students</CardTitle>
                        <Badge variant="secondary">{students.length}</Badge>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{students.length}</div>
                        <div className="text-xs text-muted-foreground">
                          Students in this class
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Assignments</CardTitle>
                        <Badge variant="secondary">{grades.length}</Badge>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{grades.length}</div>
                        <div className="text-xs text-muted-foreground">
                          Total graded assignments
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Attendance Records</CardTitle>
                        <Badge variant="secondary">{attendance.length}</Badge>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{attendance.length}</div>
                        <div className="text-xs text-muted-foreground">
                          Attendance entries recorded
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">Select a class to view details</p>
              )}
            </TabsContent>

            <TabsContent value="students">
              <Card>
                <CardHeader>
                  <CardTitle>Class Roster</CardTitle>
                  <CardDescription>
                    {selectedClass ? `Students enrolled in ${selectedClass.name}` : 'Select a class to view students'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {students.length === 0 ? (
                    <p className="text-gray-500">
                      No students enrolled in this class yet. Students need to be enrolled by an administrator.
                    </p>
                  ) : (
                    <div className="grid gap-4">
                      {students.map((student: User) => (
                        <div key={student.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div>
                            <div className="font-medium">{student.first_name} {student.last_name}</div>
                            <div className="text-sm text-gray-500">{student.email}</div>
                          </div>
                          <Badge variant="outline">Student</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="grades">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Add Grade</CardTitle>
                    <CardDescription>Record grades for assignments and exams</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateGrade} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="student_id">Student</Label>
                        <Select 
                          value={students.length > 0 ? gradeForm.student_id.toString() : 'no-students'} 
                          onValueChange={(value: string) => {
                            if (value !== 'no-students') {
                              setGradeForm((prev: CreateGradeInput) => ({ ...prev, student_id: parseInt(value) }));
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a student" />
                          </SelectTrigger>
                          <SelectContent>
                            {students.length === 0 ? (
                              <SelectItem value="no-students" disabled>No students available</SelectItem>
                            ) : (
                              students.map((student: User) => (
                                <SelectItem key={student.id} value={student.id.toString()}>
                                  {student.first_name} {student.last_name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="assignment_name">Assignment Name</Label>
                        <Input
                          id="assignment_name"
                          value={gradeForm.assignment_name}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setGradeForm((prev: CreateGradeInput) => ({ ...prev, assignment_name: e.target.value }))
                          }
                          placeholder="e.g., Midterm Exam, Quiz 1"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="points_possible">Points Possible</Label>
                        <Input
                          id="points_possible"
                          type="number"
                          value={gradeForm.points_possible}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setGradeForm((prev: CreateGradeInput) => ({ 
                              ...prev, 
                              points_possible: parseFloat(e.target.value) || 100 
                            }))
                          }
                          min={0}
                          step={0.01}
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="points_earned">Points Earned</Label>
                        <Input
                          id="points_earned"
                          type="number"
                          value={gradeForm.points_earned || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setGradeForm((prev: CreateGradeInput) => ({ 
                              ...prev, 
                              points_earned: e.target.value ? parseFloat(e.target.value) : null 
                            }))
                          }
                          min={0}
                          step={0.01}
                          placeholder="Points earned"
                        />
                      </div>

                      <div>
                        <Label htmlFor="letter_grade">Letter Grade</Label>
                        <Input
                          id="letter_grade"
                          value={gradeForm.letter_grade || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setGradeForm((prev: CreateGradeInput) => ({ 
                              ...prev, 
                              letter_grade: e.target.value || null 
                            }))
                          }
                          placeholder="e.g., A, B+, C"
                        />
                      </div>

                      <div>
                        <Label htmlFor="status">Status</Label>
                        <Select 
                          value={gradeForm.status} 
                          onValueChange={(value: GradeStatus) => 
                            setGradeForm((prev: CreateGradeInput) => ({ ...prev, status: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor="comments">Comments (Optional)</Label>
                        <Textarea
                          id="comments"
                          value={gradeForm.comments || ''}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                            setGradeForm((prev: CreateGradeInput) => ({ ...prev, comments: e.target.value || null }))
                          }
                          placeholder="Additional comments or feedback"
                          rows={3}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Button type="submit" disabled={isLoading || students.length === 0}>
                          {isLoading ? 'Recording...' : 'Record Grade'}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Grades</CardTitle>
                    <CardDescription>Recently recorded grades for this class</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {grades.length === 0 ? (
                      <p className="text-gray-500">No grades recorded yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {grades.map((grade: Grade) => (
                          <div key={grade.id} className="border p-4 rounded-lg">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-semibold">{grade.assignment_name}</h4>
                                <p className="text-sm text-gray-600">
                                  {grade.points_earned !== null ? `${grade.points_earned}/${grade.points_possible}` : `_/${grade.points_possible}`}
                                  {grade.grade_percentage && ` (${grade.grade_percentage.toFixed(1)}%)`}
                                  {grade.letter_grade && ` - ${grade.letter_grade}`}
                                </p>
                                {grade.comments && (
                                  <p className="text-sm text-gray-500 mt-1">{grade.comments}</p>
                                )}
                              </div>
                              <Badge variant={grade.status === 'published' ? "default" : "secondary"}>
                                {grade.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="attendance">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Record Attendance</CardTitle>
                    <CardDescription>Mark student attendance for today</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateAttendance} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="student_id">Student</Label>
                        <Select 
                          value={students.length > 0 ? attendanceForm.student_id.toString() : 'no-students'} 
                          onValueChange={(value: string) => {
                            if (value !== 'no-students') {
                              setAttendanceForm((prev: CreateAttendanceInput) => ({ ...prev, student_id: parseInt(value) }));
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a student" />
                          </SelectTrigger>
                          <SelectContent>
                            {students.length === 0 ? (
                              <SelectItem value="no-students" disabled>No students available</SelectItem>
                            ) : (
                              students.map((student: User) => (
                                <SelectItem key={student.id} value={student.id.toString()}>
                                  {student.first_name} {student.last_name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="date">Date</Label>
                        <Input
                          id="date"
                          type="date"
                          value={attendanceForm.date.toISOString().split('T')[0]}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setAttendanceForm((prev: CreateAttendanceInput) => ({ 
                              ...prev, 
                              date: new Date(e.target.value) 
                            }))
                          }
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="status">Status</Label>
                        <Select 
                          value={attendanceForm.status} 
                          onValueChange={(value: AttendanceStatus) => 
                            setAttendanceForm((prev: CreateAttendanceInput) => ({ ...prev, status: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="present">Present</SelectItem>
                            <SelectItem value="absent">Absent</SelectItem>
                            <SelectItem value="late">Late</SelectItem>
                            <SelectItem value="excused">Excused</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Input
                          id="notes"
                          value={attendanceForm.notes || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setAttendanceForm((prev: CreateAttendanceInput) => ({ ...prev, notes: e.target.value || null }))
                          }
                          placeholder="Additional notes"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Button type="submit" disabled={isLoading || students.length === 0}>
                          {isLoading ? 'Recording...' : 'Record Attendance'}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Attendance Records</CardTitle>
                    <CardDescription>Recent attendance records for this class</CardDescription>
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
                                <p className="font-medium">Student ID {record.student_id}</p>
                                <p className="text-sm text-gray-600">
                                  {record.date.toLocaleDateString()}
                                </p>
                                {record.notes && (
                                  <p className="text-sm text-gray-500 mt-1">{record.notes}</p>
                                )}
                              </div>
                              <Badge 
                                variant={
                                  record.status === 'present' ? 'default' : 
                                  record.status === 'late' ? 'outline' : 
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
              </div>
            </TabsContent>

            <TabsContent value="announcements">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Create Announcement</CardTitle>
                    <CardDescription>Post announcements to your students</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                      <div>
                        <Label htmlFor="title">Title</Label>
                        <Input
                          id="title"
                          value={announcementForm.title}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setAnnouncementForm((prev: CreateAnnouncementInput) => ({ ...prev, title: e.target.value }))
                          }
                          placeholder="Announcement title"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="content">Content</Label>
                        <Textarea
                          id="content"
                          value={announcementForm.content}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                            setAnnouncementForm((prev: CreateAnnouncementInput) => ({ ...prev, content: e.target.value }))
                          }
                          placeholder="Announcement content"
                          rows={4}
                          required
                        />
                      </div>

                      <Button type="submit" disabled={isLoading}>
                        {isLoading ? 'Posting...' : 'Post Announcement'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Announcements</CardTitle>
                    <CardDescription>Your recent announcements and system announcements</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {announcements.length === 0 ? (
                      <p className="text-gray-500">No announcements yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {announcements.map((announcement: Announcement) => (
                          <div key={announcement.id} className="border p-4 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-semibold">{announcement.title}</h4>
                              <Badge variant={announcement.is_published ? "default" : "secondary"}>
                                {announcement.is_published ? "Published" : "Draft"}
                              </Badge>
                            </div>
                            <p className="text-gray-600 mb-2">{announcement.content}</p>
                            <div className="text-xs text-gray-400">
                              Target: {announcement.target_audience} | 
                              Created: {announcement.created_at.toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
