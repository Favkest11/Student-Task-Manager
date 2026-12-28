import { useState,useEffect,type FormEvent } from "react";
import { api, type Task } from "../lib/api";
import { Calendar, Pencil, Plus, Trash2 } from "lucide-react";
interface ManageTasksProps {
    subjectId: string;
    onClose: () => void;
    
}
function ManageTasks({ subjectId, onClose }: ManageTasksProps){
    const[loading,setLoading]=useState<boolean>(false)
    const[showAddTaskMenu,setShowAddTaskMenu]=useState<boolean>(false);
    const[tasks,setTasks]=useState<Task[]>([])
    const[editTitle,setEditTitle]=useState('');
    const[editDescription,setEditDescription]=useState('');
    const[editDeadline,setEditDeadline]=useState('');
    const[editingId,setEditingId]=useState<string |null>(null);
    const handleAddTask=async(e:FormEvent<HTMLFormElement>)=>{
        e.preventDefault();
        setLoading(true);
        const formData=new FormData(e.currentTarget);
        const title=formData.get('title')as string;
        const description=formData.get('description')as string;
        const deadline=formData.get('deadline') as string;
        try{
            await api.tasks.create({
              title,
              description,
              deadline,
              subjectId
            });
            setShowAddTaskMenu(false);
            fetchTasks();
        }
        catch(error:any){
            alert(error.message);
        }
        finally{
            setLoading(false);
        }
       
     }
     const fetchTasks=async()=>{
        try{
            setTasks(await api.tasks.list(subjectId))
        }
        catch(error:any){
            alert(error.message)
        }
     }
     useEffect(() => {
        fetchTasks();
    }, []);
    const handleDeleteTask=async(id:string)=>{
         const isConfirmed = window.confirm("Are you sure you want to delete this task");
        if (!isConfirmed) return;
        try{
            await api.tasks.remove(id);
            fetchTasks();
        }
        catch(error:any){
            alert(error.message);
        }
    }
    const startEditing=(task:Task)=>{
        setEditingId(task.id);
        setEditTitle(task.title);
        setEditDescription(task.description);
        setEditDeadline(task.deadline);

    }
    const handleEditTask=async(id:string,e:FormEvent<HTMLFormElement>)=>{
        e.preventDefault();
        try{
            await api.tasks.update(id,{
                title:editTitle,
                description:editDescription,
                deadline:editDeadline
            });
            fetchTasks();
            setEditingId(null);
        }
        catch(error:any){
            alert(error.message);
        }
    }
    return (
        <div className="manage-tasks-container">
            {!showAddTaskMenu && (
                <button className="btn-add-task" onClick={() => setShowAddTaskMenu(true)}>
                    <Plus size={16} /> Add Task
                </button>
            )}
            {showAddTaskMenu && (
                <div className="task-form">
                    <h4 style={{ marginTop: 0 }}>Create New Task</h4>
                    <form onSubmit={handleAddTask}>
                        <label>Task Title</label>
                        <input required type='text' name='title' placeholder="e.g. Complete Calculus Assignment" />
                        
                        <label>Description</label>
                        <input type='text' name='description' placeholder="e.g. Solve problems 1-20" />
                        
                        <label>Deadline</label>
                        <input required type='datetime-local' name='deadline' />
                        
                        <div className="task-form-actions">
                            <button type='button' className="btn-manage" onClick={() => setShowAddTaskMenu(false)}>Cancel</button>
                            <button type='submit' className="btn-primary" disabled={loading}>Save Task</button>
                        </div>
                    </form>
                </div>
            )}
            <div className="tasks-count">
                Tasks ({tasks.length})
            </div>
            {tasks.length === 0 ? (
                <p style={{ color: '#6b7280', textAlign: 'center', padding: '20px 0' }}>No tasks assigned yet.</p>
            ) : (
                <ul className="tasks-list">
                    {tasks.map(task => (
                        <li key={task.id} className="task-card">
                            {editingId === task.id ? (
                                <form onSubmit={(e) => handleEditTask(task.id, e)} style={{ width: '100%' }}>
                                    <input required type='text' name='title' value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                                    <input type='text' name='description' value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                                    <input required type='datetime-local' name='deadline' value={editDeadline} onChange={(e) => setEditDeadline(e.target.value)} />
                                    <div className="task-form-actions">
                                        <button type="button" className="btn-manage" onClick={() => setEditingId(null)}>Cancel</button>
                                        <button type='submit' className="btn-primary">Save changes</button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div className="task-info">
                                        <h4>{task.title}</h4>
                                        <p>{task.description}</p>
                                        <div className="task-deadline">
                                            <Calendar size={14} /> 
                                            Due: {new Date(task.deadline).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                                        </div>
                                    </div>
                                    <div className="task-actions">
                                        <button aria-label={`Edit ${task.title}`} onClick={() => startEditing(task)}><Pencil size={18} /></button>
                                        <button className="delete-btn" aria-label={`Delete ${task.title}`} onClick={() => handleDeleteTask(task.id)}><Trash2 size={18} /></button>
                                    </div>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
                <button className="btn-manage" style={{ width: 'auto', padding: '8px 24px' }} onClick={onClose}>
                    Close
                </button>
            </div>
        </div>
    )
}
export default ManageTasks;