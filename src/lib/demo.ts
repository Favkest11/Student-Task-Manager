// In-browser stand-in for the backend, used by the public demo.
// It answers the same requests as /server, but keeps the data in localStorage,
// so every visitor has a private copy and the demo works without a running server.
import type { Subject, Task, User, UserRole } from './api';

const DATA_KEY = 'stm_demo_data';
const ROLE_KEY = 'stm_demo_role';

type StoredTask = Omit<Task, 'status' | 'subjects'>;

interface DemoData {
    subjects: Subject[];
    tasks: StoredTask[];
    /** Ids of the tasks the demo student has completed. */
    done: string[];
}

// Used when localStorage is blocked: the demo then lasts until the page is reloaded.
const memory = new Map<string, string>();

function read(key: string): string | null {
    try {
        return localStorage.getItem(key) ?? memory.get(key) ?? null;
    } catch {
        return memory.get(key) ?? null;
    }
}

function write(key: string, value: string | null) {
    if (value === null) memory.delete(key);
    else memory.set(key, value);
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        // kept in memory
    }
}

/** Local date and time N days from now, in the format of <input type="datetime-local">. */
function deadline(days: number, time: string): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${time}`;
}

function sampleData(): DemoData {
    const created_at = new Date().toISOString();
    const subject = (id: string, title: string, description: string): Subject => ({ id, title, description, created_at });
    const task = (id: string, subject_id: string, title: string, description: string, due: string): StoredTask => ({
        id, subject_id, title, description, deadline: due, created_at,
    });
    return {
        subjects: [
            subject('web', 'Web Development', 'React, TypeScript and working with an API'),
            subject('db', 'Databases', 'Data modelling and SQL'),
            subject('math', 'Discrete Mathematics', 'Logic, sets and graphs'),
        ],
        tasks: [
            task('t1', 'web', 'Build a task list component', 'Add, edit and delete items. Use TypeScript types for props.', deadline(1, '18:00')),
            task('t2', 'db', 'Design a library database', 'Draw an ER diagram with at least five tables.', deadline(3, '23:59')),
            task('t3', 'math', 'Graph theory exercises', 'Problems 1–12 from chapter 4.', deadline(-2, '12:00')),
            task('t4', 'web', 'Read about React effects', 'Prepare two questions for the next class.', deadline(-4, '10:00')),
            task('t5', 'db', 'SQL joins worksheet', 'Write queries for all ten questions.', deadline(12, '20:00')),
        ],
        done: ['t4'],
    };
}

function load(): DemoData {
    try {
        const data = JSON.parse(read(DATA_KEY) ?? '') as DemoData;
        if (Array.isArray(data.subjects) && Array.isArray(data.tasks) && Array.isArray(data.done)) return data;
    } catch {
        // no saved data yet, or it is damaged
    }
    return sampleData();
}

export function getDemoUser(): User | null {
    const role = read(ROLE_KEY);
    if (role !== 'teacher' && role !== 'student') return null;
    return { id: `demo-${role}`, email: `${role}@demo.com`, role };
}

export function setDemoRole(role: UserRole | null) {
    write(ROLE_KEY, role);
}

export function resetDemoData() {
    write(DATA_KEY, null);
}

function requireText(value: unknown, field: string): string {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) throw new Error(`${field} is required`);
    return text;
}

const optionalText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export function demoRequest(method: string, fullPath: string, body: unknown): unknown {
    const user = getDemoUser();
    if (!user) throw new Error('The demo has ended');

    const url = new URL(fullPath, 'http://demo');
    const [resource, rawId, action] = url.pathname.replace('/api/', '').split('/');
    const id = rawId ? decodeURIComponent(rawId) : undefined;
    const input = (body ?? {}) as Record<string, unknown>;
    const data = load();
    const save = () => write(DATA_KEY, JSON.stringify(data));

    const toTask = (t: StoredTask): Task => ({
        ...t,
        subjects: { title: data.subjects.find((s) => s.id === t.subject_id)?.title ?? '' },
        ...(user.role === 'student' ? { status: data.done.includes(t.id) ? 'Done' : 'To Do' } : {}),
    });

    if (resource === 'tasks' && action === 'status' && id) {
        if (user.role !== 'student') throw new Error('Only students can do this');
        data.done = data.done.filter((x) => x !== id);
        if (input.status === 'Done') data.done.push(id);
        save();
        return { id, status: input.status };
    }

    if (method === 'GET') {
        if (resource === 'subjects') return { subjects: data.subjects };
        if (resource === 'tasks') {
            const subjectId = url.searchParams.get('subjectId');
            return { tasks: data.tasks.filter((t) => !subjectId || t.subject_id === subjectId).map(toTask) };
        }
    }

    // Everything below changes subjects or tasks: teachers only, as on the server
    if (user.role !== 'teacher') throw new Error('Only teachers can do this');

    if (resource === 'subjects') {
        if (method === 'POST') {
            const subject: Subject = {
                id: crypto.randomUUID(),
                title: requireText(input.title, 'Subject name'),
                description: optionalText(input.description),
                created_at: new Date().toISOString(),
            };
            data.subjects.unshift(subject);
            save();
            return { subject };
        }
        const subject = data.subjects.find((s) => s.id === id);
        if (!subject) throw new Error('Subject not found');
        if (method === 'PATCH') {
            if (input.title !== undefined) subject.title = requireText(input.title, 'Subject name');
            if (input.description !== undefined) subject.description = optionalText(input.description);
            save();
            return { subject };
        }
        if (method === 'DELETE') {
            data.subjects = data.subjects.filter((s) => s.id !== id);
            data.tasks = data.tasks.filter((t) => t.subject_id !== id);
            save();
            return null;
        }
    }

    if (resource === 'tasks') {
        if (method === 'POST') {
            const task: StoredTask = {
                id: crypto.randomUUID(),
                subject_id: requireText(input.subjectId, 'Subject'),
                title: requireText(input.title, 'Task title'),
                description: optionalText(input.description),
                deadline: requireText(input.deadline, 'Deadline'),
                created_at: new Date().toISOString(),
            };
            data.tasks.unshift(task);
            save();
            return { task: toTask(task) };
        }
        const task = data.tasks.find((t) => t.id === id);
        if (!task) throw new Error('Task not found');
        if (method === 'PATCH') {
            if (input.title !== undefined) task.title = requireText(input.title, 'Task title');
            if (input.description !== undefined) task.description = optionalText(input.description);
            if (input.deadline !== undefined) task.deadline = requireText(input.deadline, 'Deadline');
            save();
            return { task: toTask(task) };
        }
        if (method === 'DELETE') {
            data.tasks = data.tasks.filter((t) => t.id !== id);
            data.done = data.done.filter((x) => x !== id);
            save();
            return null;
        }
    }

    throw new Error('Not available in the demo');
}
