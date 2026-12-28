import { auth, type User } from '../lib/api';
import './DemoBar.css';

function DemoBar({ user, onReset }: { user: User; onReset: () => void }) {
    const otherRole = user.role === 'teacher' ? 'student' : 'teacher';
    return (
        <div className="demo-bar">
            <span>Demo: your changes are saved only in this browser.</span>
            <span className="demo-bar-actions">
                <button type="button" onClick={() => auth.startDemo(otherRole)}>View as {otherRole}</button>
                <button type="button" onClick={onReset}>Reset data</button>
            </span>
        </div>
    );
}
export default DemoBar;
