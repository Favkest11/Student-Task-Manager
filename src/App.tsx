import { useState, useEffect } from 'react'
import { auth, type User } from './lib/api'
import RegisterForm from './components/RegisterForm';
import LoginForm from './components/LoginForm';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import DemoBar from './components/DemoBar';
function App() {
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  // changing it remounts the dashboard, so it loads the data again
  const [dataVersion, setDataVersion] = useState<number>(0);
  // false until the saved session has been checked, so the login form does not flash on reload
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = auth.onChange(setUser)
    auth.restore().finally(() => setReady(true))
    return unsubscribe
  }, [])
  if (!ready) {
    return null
  }
  if (user) {
    const Dashboard = user.role === "teacher" ? TeacherDashboard : StudentDashboard;
    return (
      <>
        {auth.isDemo() && (
          <DemoBar
            user={user}
            onReset={() => {
              auth.resetDemo();
              setDataVersion((v) => v + 1);
            }}
          />
        )}
        <Dashboard key={dataVersion} />
      </>
    );
  }

  return (
    <div>
      {isLogin ? (
        <LoginForm onSwitchToRegister={() => setIsLogin(false)} />
      ) : (
        <RegisterForm onSwitchToLogin={() => setIsLogin(true)} />
      )}
    </div>
  )
}

export default App
