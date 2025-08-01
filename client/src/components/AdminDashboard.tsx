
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
  Course, 
  Class, 
  CreateUserInput, 
  CreateCourseInput, 
  CreateClassInput,
  CreateAnnouncementInput,
  UserRole,
  AnnouncementTarget
} from '../../../server/src/schema';

interface AdminDashboardProps {
  user: User;
}

export function AdminDashboard({ user }: AdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Form states
  const [userForm, setUserForm] = useState<CreateUserInput>({
    email: '',
    password: '',
    role: 'student',
    first_name: '',
    last_name: '',
    phone: null,
    address: null,
    date_of_birth: null,
    is_active: true
  });

  const [courseForm, setCourseForm] = useState<CreateCourseInput>({
    code: '',
    name: '',
    description: null,
    credits: 1,
    is_active: true
  });

  const [classForm, setClassForm] = useState<CreateClassInput>({
    course_id: 0,
    teacher_id: null,
    name: '',
    section: '',
    schedule: null,
    room: null,
    max_students: null,
    semester: '',
    academic_year: '',
    is_active: true
  });

  const [announcementForm, setAnnouncementForm] = useState<CreateAnnouncementInput>({
    title: '',
    content: '',
    target_audience: 'all',
    class_id: null,
    is_published: true,
    publish_date: null,
    expire_date: null
  });

  // Load data
  const loadUsers = useCallback(async () => {
    try {
      const result = await trpc.getUsers.query();
      setUsers(result);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  }, []);

  const loadCourses = useCallback(async () => {
    try {
      const result = await trpc.getCourses.query();
      setCourses(result);
    } catch (error) {
      console.error('Failed to load courses:', error);
    }
  }, []);

  const loadClasses = useCallback(async () => {
    try {
      const result = await trpc.getClasses.query();
      setClasses(result);
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  }, []);

  useEffect(() => {
    loadUsers();
    loadCourses();
    loadClasses();
  }, [loadUsers, loadCourses, loadClasses]);

  // Create handlers
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const result = await trpc.createUser.mutate(userForm);
      setUsers((prev: User[]) => [...prev, result]);
      setUserForm({
        email: '',
        password: '',
        role: 'student',
        first_name: '',
        last_name: '',
        phone: null,
        address: null,
        date_of_birth: null,
        is_active: true
      });
    } catch (error) {
      console.error('Failed to create user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const result = await trpc.createCourse.mutate(courseForm);
      setCourses((prev: Course[]) => [...prev, result]);
      setCourseForm({
        code: '',
        name: '',
        description: null,
        credits: 1,
        is_active: true
      });
    } catch (error) {
      console.error('Failed to create course:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const result = await trpc.createClass.mutate(classForm);
      setClasses((prev: Class[]) => [...prev, result]);
      setClassForm({
        course_id: 0,
        teacher_id: null,
        name: '',
        section: '',
        schedule: null,
        room: null,
        max_students: null,
        semester: '',
        academic_year: '',
        is_active: true
      });
    } catch (error) {
      console.error('Failed to create class:', error);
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
        authorId: user.id
      });
      setAnnouncementForm({
        title: '',
        content: '',
        target_audience: 'all',
        class_id: null,
        is_published: true,
        publish_date: null,
        expire_date: null
      });
    } catch (error) {
      console.error('Failed to create announcement:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const teachers = users.filter((u: User) => u.role === 'teacher');
  const students = users.filter((u: User) => u.role === 'student');
  const administrators = users.filter((u: User) => u.role === 'administrator');

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Administrator Dashboard</h2>
        <p className="text-gray-600">Manage users, courses, classes, and system announcements</p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">📊 Overview</TabsTrigger>
          <TabsTrigger value="users">👥 Users</TabsTrigger>
          <TabsTrigger value="courses">📚 Courses</TabsTrigger>
          <TabsTrigger value="classes">🏫 Classes</TabsTrigger>
          <TabsTrigger value="enrollments">📝 Enrollments</TabsTrigger>
          <TabsTrigger value="announcements">📢 Announcements</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Badge variant="secondary">{users.length}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{users.length}</div>
                <div className="text-xs text-muted-foreground">
                  {administrators.length} admins, {teachers.length} teachers, {students.length} students
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Courses</CardTitle>
                <Badge variant="secondary">{courses.length}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{courses.length}</div>
                <div className="text-xs text-muted-foreground">
                  Active courses in system
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Classes</CardTitle>
                <Badge variant="secondary">{classes.length}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{classes.length}</div>
                <div className="text-xs text-muted-foreground">
                  Active class sections
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Teachers</CardTitle>
                <Badge variant="secondary">{teachers.length}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{teachers.length}</div>
                <div className="text-xs text-muted-foreground">
                  Active teaching staff
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New User</CardTitle>
                <CardDescription>Add administrators, teachers, or students to the system</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={userForm.email}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setUserForm((prev: CreateUserInput) => ({ ...prev, email: e.target.value }))
                      }
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={userForm.password}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setUserForm((prev: CreateUserInput) => ({ ...prev, password: e.target.value }))
                      }
                      required
                      minLength={6}
                    />
                  </div>

                  <div>
                    <Label htmlFor="first_name">First Name</Label>
                    <Input
                      id="first_name"
                      value={userForm.first_name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setUserForm((prev: CreateUserInput) => ({ ...prev, first_name: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="last_name">Last Name</Label>
                    <Input
                      id="last_name"
                      value={userForm.last_name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setUserForm((prev: CreateUserInput) => ({ ...prev, last_name: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Select 
                      value={userForm.role} 
                      onValueChange={(value: UserRole) => 
                        setUserForm((prev: CreateUserInput) => ({ ...prev, role: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="administrator">Administrator</SelectItem>
                        <SelectItem value="teacher">Teacher</SelectItem>
                        <SelectItem value="student">Student</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone (Optional)</Label>
                    <Input
                      id="phone"
                      value={userForm.phone || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setUserForm((prev: CreateUserInput) => ({ ...prev, phone: e.target.value || null }))
                      }
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? 'Creating...' : 'Create User'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>View and manage all system users</CardDescription>
              </CardHeader>
              <CardContent>
                {users.length === 0 ? (
                  <p className="text-gray-500">No users found. Create some users above!</p>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <h4 className="font-semibold mb-2">Administrators ({administrators.length})</h4>
                        <div className="space-y-2">
                          {administrators.map((user: User) => (
                            <div key={user.id} className="p-3 border rounded-lg">
                              <div className="font-medium">{user.first_name} {user.last_name}</div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-2">Teachers ({teachers.length})</h4>
                        <div className="space-y-2">
                          {teachers.map((user: User) => (
                            <div key={user.id} className="p-3 border rounded-lg">
                              <div className="font-medium">{user.first_name} {user.last_name}</div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-2">Students ({students.length})</h4>
                        <div className="space-y-2">
                          {students.map((user: User) => (
                            <div key={user.id} className="p-3 border rounded-lg">
                              <div className="font-medium">{user.first_name} {user.last_name}</div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="courses">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New Course</CardTitle>
                <CardDescription>Add courses to the curriculum</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateCourse} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="code">Course Code</Label>
                    <Input
                      id="code"
                      value={courseForm.code}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCourseForm((prev: CreateCourseInput) => ({ ...prev, code: e.target.value }))
                      }
                      placeholder="e.g., MATH101"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="name">Course Name</Label>
                    <Input
                      id="name"
                      value={courseForm.name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCourseForm((prev: CreateCourseInput) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="e.g., Introduction to Mathematics"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="credits">Credits</Label>
                    <Input
                      id="credits"
                      type="number"
                      value={courseForm.credits}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCourseForm((prev: CreateCourseInput) => ({ ...prev, credits: parseInt(e.target.value) || 1 }))
                      }
                      min={1}
                      max={6}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Input
                      id="description"
                      value={courseForm.description || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCourseForm((prev: CreateCourseInput) => ({ ...prev, description: e.target.value || null }))
                      }
                      placeholder="Course description"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? 'Creating...' : 'Create Course'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Course Management</CardTitle>
                <CardDescription>View and manage all courses</CardDescription>
              </CardHeader>
              <CardContent>
                {courses.length === 0 ? (
                  <p className="text-gray-500">No courses found. Create some courses above!</p>
                ) : (
                  <div className="grid gap-4">
                    {courses.map((course: Course) => (
                      <div key={course.id} className="border p-4 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-lg">{course.code} - {course.name}</h3>
                            {course.description && (
                              <p className="text-gray-600 mt-1">{course.description}</p>
                            )}
                            <div className="mt-2 flex items-center space-x-4">
                              <Badge variant="outline">{course.credits} Credits</Badge>
                              <Badge variant={course.is_active ? "default" : "secondary"}>
                                {course.is_active ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="classes">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New Class</CardTitle>
                <CardDescription>Create class sections for courses</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateClass} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="course_id">Course</Label>
                    <Select 
                      value={courses.length > 0 && classForm.course_id > 0 ? classForm.course_id.toString() : 'no-courses'} 
                      onValueChange={(value: string) => {
                        if (value !== 'no-courses') {
                          setClassForm((prev: CreateClassInput) => ({ ...prev, course_id: parseInt(value) }));
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a course" />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.length === 0 ? (
                          <SelectItem value="no-courses" disabled>No courses available</SelectItem>
                        ) : (
                          courses.map((course: Course) => (
                            <SelectItem key={course.id} value={course.id.toString()}>
                              {course.code} - {course.name}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="teacher_id">Teacher (Optional)</Label>
                    <Select 
                      value={classForm.teacher_id?.toString() || 'none'} 
                      onValueChange={(value: string) => 
                        setClassForm((prev: CreateClassInput) => ({ 
                          ...prev, 
                          teacher_id: value === 'none' ? null : parseInt(value)
                        }))
                      
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a teacher" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No teacher assigned</SelectItem>
                        {teachers.map((teacher: User) => (
                          <SelectItem key={teacher.id} value={teacher.id.toString()}>
                            {teacher.first_name} {teacher.last_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="name">Class Name</Label>
                    <Input
                      id="name"
                      value={classForm.name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setClassForm((prev: CreateClassInput) => ({ ...prev, name: e.target.value }))
                      }
                      placeholder="e.g., Introduction to Mathematics"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="section">Section</Label>
                    <Input
                      id="section"
                      value={classForm.section}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setClassForm((prev: CreateClassInput) => ({ ...prev, section: e.target.value }))
                      }
                      placeholder="e.g., A, B, 001"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="semester">Semester</Label>
                    <Input
                      id="semester"
                      value={classForm.semester}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setClassForm((prev: CreateClassInput) => ({ ...prev, semester: e.target.value }))
                      }
                      placeholder="e.g., Fall, Spring, Summer"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="academic_year">Academic Year</Label>
                    <Input
                      id="academic_year"
                      value={classForm.academic_year}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setClassForm((prev: CreateClassInput) => ({ ...prev, academic_year: e.target.value }))
                      }
                      placeholder="e.g., 2024-2025"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="room">Room (Optional)</Label>
                    <Input
                      id="room"
                      value={classForm.room || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setClassForm((prev: CreateClassInput) => ({ ...prev, room: e.target.value || null }))
                      }
                      placeholder="e.g., Room 101"
                    />
                  </div>

                  <div>
                    <Label htmlFor="max_students">Max Students (Optional)</Label>
                    <Input
                      id="max_students"
                      type="number"
                      value={classForm.max_students || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setClassForm((prev: CreateClassInput) => ({ 
                          ...prev, 
                          max_students: e.target.value ? parseInt(e.target.value) : null 
                        }))
                      }
                      min={1}
                      placeholder="e.g., 30"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Button type="submit" disabled={isLoading || courses.length === 0}>
                      {isLoading ? 'Creating...' : 'Create Class'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Class Management</CardTitle>
                <CardDescription>View and manage all class sections</CardDescription>
              </CardHeader>
              <CardContent>
                {classes.length === 0 ? (
                  <p className="text-gray-500">No classes found. Create some classes above!</p>
                ) : (
                  <div className="grid gap-4">
                    {classes.map((classItem: Class) => (
                      <div key={classItem.id} className="border p-4 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-lg">{classItem.name} - Section {classItem.section}</h3>
                            <div className="mt-2 space-y-1 text-sm text-gray-600">
                              <p><strong>Semester:</strong> {classItem.semester} {classItem.academic_year}</p>
                              {classItem.room && <p><strong>Room:</strong> {classItem.room}</p>}
                              {classItem.schedule && <p><strong>Schedule:</strong> {classItem.schedule}</p>}
                              {classItem.max_students && <p><strong>Max Students:</strong> {classItem.max_students}</p>}
                            </div>
                            <div className="mt-3">
                              <Badge variant={classItem.is_active ? "default" : "secondary"}>
                                {classItem.is_active ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="enrollments">
          <Card>
            <CardHeader>
              <CardTitle>Enrollment Management</CardTitle>
              <CardDescription>Manage student enrollments in classes</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500">
                Enrollment management functionality will be available once students and classes are created.
                This would allow administrators to:
              </p>
              <ul className="list-disc list-inside mt-3 space-y-1 text-gray-600">
                <li>Enroll students in specific classes</li>
                <li>View enrollment lists for each class</li>
                <li>Manage student schedules</li>
                <li>Handle enrollment capacity limits</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="announcements">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create Announcement</CardTitle>
                <CardDescription>Post announcements to different user groups</CardDescription>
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

                  <div>
                    <Label htmlFor="target_audience">Target Audience</Label>
                    <Select 
                      value={announcementForm.target_audience} 
                      onValueChange={(value: AnnouncementTarget) => 
                        setAnnouncementForm((prev: CreateAnnouncementInput) => ({ ...prev, target_audience: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Users</SelectItem>
                        <SelectItem value="administrators">Administrators Only</SelectItem>
                        <SelectItem value="teachers">Teachers Only</SelectItem>
                        <SelectItem value="students">Students Only</SelectItem>
                        <SelectItem value="class">Specific Class</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {announcementForm.target_audience === 'class' && (
                    <div>
                      <Label htmlFor="class_id">Class</Label>
                      <Select 
                        value={classes.length > 0 && announcementForm.class_id ? announcementForm.class_id.toString() : 'no-classes'} 
                        onValueChange={(value: string) => 
                          setAnnouncementForm((prev: CreateAnnouncementInput) => ({
                            ...prev, 
                            class_id: value === 'no-classes' ? null : parseInt(value)
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a class" />
                        </SelectTrigger>
                        <SelectContent>
                          {classes.length === 0 ? (
                            <SelectItem value="no-classes" disabled>No classes available</SelectItem>
                          ) : (
                            classes.map((classItem: Class) => (
                              <SelectItem key={classItem.id} value={classItem.id.toString()}>
                                {classItem.name} - Section {classItem.section}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? 'Creating...' : 'Create Announcement'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
