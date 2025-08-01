
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import type { User } from '../../server/src/schema';

// Import components
import { AdminDashboard } from '@/components/AdminDashboard';
import { TeacherDashboard } from '@/components/TeacherDashboard';
import { StudentDashboard } from '@/components/StudentDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Load all users for demo login (in production, this would be authentication)
  const loadUsers = useCallback(async () => {
    try {
      const result = await trpc.getUsers.query();
      setUsers(result);
    } catch {
      console.error('Failed to load users');
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleLogin = async (user: User) => {
    setIsLoading(true);
    try {
      // In a real app, this would validate credentials
      setCurrentUser(user);
      setError('');
    } catch {
      setError('Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // Demo login screen with role-based user selection
  if (!currentUser) {
    const adminUsers = users.filter((user: User) => user.role === 'administrator');
    const teacherUsers = users.filter((user: User) => user.role === 'teacher');
    const studentUsers = users.filter((user: User) => user.role === 'student');

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-4xl">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold text-blue-900">🎓 School Management System</CardTitle>
            <CardDescription className="text-lg">
              Select a user role to explore the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded">
                {error}
              </div>
            )}
            
            <Tabs defaultValue="administrator" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="administrator">👨‍💼 Administrator</TabsTrigger>
                <TabsTrigger value="teacher">👩‍🏫 Teacher</TabsTrigger>
                <TabsTrigger value="student">👨‍🎓 Student</TabsTrigger>
              </TabsList>

              <TabsContent value="administrator" className="space-y-4">
                <div className="text-center mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">Administrator Access</h3>
                  <p className="text-gray-600">Full system management capabilities</p>
                </div>
                
                {adminUsers.length > 0 ? (
                  <div className="grid gap-3">
                    {adminUsers.map((user: User) => (
                      <Button
                        key={user.id}
                        variant="outline"
                        className="p-4 h-auto text-left justify-start"
                        onClick={() => handleLogin(user)}
                        disabled={isLoading}
                      >
                        <div>
                          <div className="font-medium">{user.first_name} {user.last_name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500">No administrator accounts available</p>
                )}
              </TabsContent>

              <TabsContent value="teacher" className="space-y-4">
                <div className="text-center mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">Teacher Access</h3>
                  <p className="text-gray-600">Manage classes, grades, and attendance</p>
                </div>
                
                {teacherUsers.length > 0 ? (
                  <div className="grid gap-3">
                    {teacherUsers.map((user: User) => (
                      <Button
                        key={user.id}
                        variant="outline"
                        className="p-4 h-auto text-left justify-start"
                        onClick={() => handleLogin(user)}
                        disabled={isLoading}
                      >
                        <div>
                          <div className="font-medium">{user.first_name} {user.last_name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500">No teacher accounts available</p>
                )}
              </TabsContent>

              <TabsContent value="student" className="space-y-4">
                <div className="text-center mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">Student Access</h3>
                  <p className="text-gray-600">View grades, attendance, and announcements</p>
                </div>
                
                {studentUsers.length > 0 ? (
                  <div className="grid gap-3">
                    {studentUsers.map((user: User) => (
                      <Button
                        key={user.id}
                        variant="outline"
                        className="p-4 h-auto text-left justify-start"
                        onClick={() => handleLogin(user)}
                        disabled={isLoading}
                      >
                        <div>
                          <div className="font-medium">{user.first_name} {user.last_name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500">No student accounts available</p>
                )}
              </TabsContent>
            </Tabs>

            {users.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No users found in the system.</p>
                <p className="text-sm text-gray-400">
                  The backend handlers are currently using placeholder implementations.
                  In a real system, you would create users through the admin interface.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main application with role-based dashboard
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-blue-900">🎓 School Management</h1>
              <Badge variant="outline" className="capitalize">
                {currentUser.role}
              </Badge>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="font-medium text-gray-900">
                  {currentUser.first_name} {currentUser.last_name}
                </div>
                <div className="text-sm text-gray-500">{currentUser.email}</div>
              </div>
              <Button variant="outline" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentUser.role === 'administrator' && <AdminDashboard user={currentUser} />}
        {currentUser.role === 'teacher' && <TeacherDashboard user={currentUser} />}
        {currentUser.role === 'student' && <StudentDashboard user={currentUser} />}
      </main>
    </div>
  );
}

export default App;
