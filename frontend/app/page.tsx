"use client";

import { authClient, jwtToken } from "@/lib/auth-client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AnimatedBackground from "./components/AnimatedBackground";
import Link from "next/link";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format, isPast, isToday } from 'date-fns';

type Task = {
  id: number;
  title: string;
  description?: string;
  completed: boolean;
  owner_id: string;
  due_date?: string;
  priority: string;   // high, medium, low
  category?: string;
  category_color?: string;
  order: number;
};

// Sortable Task Item Component
function SortableTaskItem({ task, onToggle, onDelete, onEdit, isEditing, editingTitle, setEditingTitle, onSave, onCancel }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'high': return 'text-red-400 border-red-500/30 bg-red-500/10';
      case 'medium': return 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10';
      case 'low': return 'text-green-400 border-green-500/30 bg-green-500/10';
      default: return 'text-gray-400 border-white/10 bg-white/5';
    }
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      layoutId={task.id.toString()}
      className={`glass-card p-4 flex items-center gap-4 group relative ${task.completed ? 'opacity-60' : ''}`}
    >
      {/* Drag Handle */}
      <div {...attributes} {...listeners} className="cursor-grab text-white/20 hover:text-white/60">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg>
      </div>

      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task)}
        className="custom-checkbox flex-shrink-0"
      />

      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={editingTitle}
              onChange={(e) => setEditingTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSave(task);
                if (e.key === 'Escape') onCancel();
              }}
              className="flex-1 px-3 py-1 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none input-glow"
              autoFocus
            />
            <button onClick={() => onSave(task)} className="text-green-400 hover:bg-green-500/20 p-1 rounded"><svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg></button>
            <button onClick={onCancel} className="text-white/40 hover:bg-white/10 p-1 rounded"><svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <span
              className={`text-lg transition-all truncate cursor-pointer ${task.completed ? 'line-through text-white/40' : 'text-white'}`}
              onDoubleClick={() => onEdit(task)}
            >
              {task.title}
            </span>
            <div className="flex items-center gap-2 text-xs">
              {task.category && (
                <span className="px-2 py-0.5 rounded-full border" style={{ borderColor: task.category_color, color: task.category_color, backgroundColor: `${task.category_color}20` }}>
                  {task.category}
                </span>
              )}
              <span className={`px-2 py-0.5 rounded-full border capitalize ${getPriorityColor(task.priority)}`}>
                {task.priority}
              </span>
              {task.due_date && (
                <span className={`flex items-center gap-1 ${isPast(new Date(task.due_date)) && !isToday(new Date(task.due_date)) ? 'text-red-400' : isToday(new Date(task.due_date)) ? 'text-orange-400' : 'text-white/40'}`}>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  {format(new Date(task.due_date), 'MMM d')}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <button onClick={() => onDelete(task.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-white/20 hover:text-red-400">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
      </button>
    </motion.div>
  );
}

// Helper function to get JWT token
const getToken = async (): Promise<string> => {
  try {
    const tokenResponse = await authClient.token();
    if (tokenResponse.data?.token) return tokenResponse.data.token;
  } catch (e) {
    console.log("authClient.token() failed, falling back to jwtToken variable");
  }
  return jwtToken || "";
};

export default function Home() {
  const { data: session, isPending } = authClient.useSession();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  // Auth Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authError, setAuthError] = useState("");

  // New Task State
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [newCategory, setNewCategory] = useState("");
  const [newDueDate, setNewDueDate] = useState("");

  // Editing State
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  // Filter State
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (session?.user) fetchTasks();
  }, [session]);

  const fetchTasks = async () => {
    if (!session?.user) return;
    try {
      const token = await getToken();
      const res = await fetch(`http://localhost:8000/api/${session.user.id}/tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setTasks(await res.json());
    } catch (err) {
      console.error("Failed to fetch tasks", err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !session?.user) return;

    setLoading(true);

    // Optimistic update
    const tempId = Date.now();
    const optimisticTask: Task = {
      id: tempId,
      title: newTaskTitle,
      completed: false,
      owner_id: session.user.id,
      priority: newPriority,
      category: newCategory || undefined,
      due_date: newDueDate ? new Date(newDueDate).toISOString() : undefined,
      category_color: newCategory ? `#${Math.floor(Math.random() * 16777215).toString(16)}` : undefined,
      order: tasks.length
    };

    setTasks(prev => [...prev, optimisticTask]);
    setNewTaskTitle("");
    setNewCategory("");
    setNewDueDate("");
    setNewPriority("medium");

    try {
      const token = await getToken();
      const body = {
        title: optimisticTask.title,
        priority: optimisticTask.priority,
        category: optimisticTask.category,
        due_date: optimisticTask.due_date,
        category_color: optimisticTask.category_color,
        owner_id: session.user.id
      };

      const res = await fetch(`http://localhost:8000/api/${session.user.id}/tasks`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const newTask = await res.json();
        // Replace temp task with real one
        setTasks(prev => prev.map(t => t.id === tempId ? newTask : t));
      } else {
        // Revert on failure
        setTasks(prev => prev.filter(t => t.id !== tempId));
        console.error("Failed to create task");
      }
    } catch (err) {
      setTasks(prev => prev.filter(t => t.id !== tempId));
      console.error("Failed to create task", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setTasks((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over?.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);

        // Sync order to backend
        const orderUpdates = newOrder.map((task, index) => ({ id: task.id, order: index }));
        updateTaskOrder(orderUpdates);

        return newOrder;
      });
    }
  };

  const updateTaskOrder = async (orderUpdates: any[]) => {
    if (!session?.user) return;
    try {
      const token = await getToken();
      await fetch(`http://localhost:8000/api/${session.user.id}/tasks/reorder`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(orderUpdates)
      });
    } catch (e) { console.error(e); }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!session?.user) return;

    // Optimistic update
    const previousTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== taskId));

    try {
      const token = await getToken();
      const res = await fetch(`http://localhost:8000/api/${session.user.id}/tasks/${taskId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to delete");
    } catch (err) {
      console.error(err);
      setTasks(previousTasks); // Revert
    }
  };

  const handleToggleComplete = async (task: Task) => {
    if (!session?.user) return;

    // Optimistic update
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));

    try {
      const token = await getToken();
      const res = await fetch(`http://localhost:8000/api/${session.user.id}/tasks/${task.id}/complete`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch (err) {
      console.error(err);
      // Revert
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));
    }
  };

  const cancelEditing = () => {
    setEditingTaskId(null);
    setEditingTitle("");
  };

  const handleUpdateTask = async (task: Task) => {
    if (!session?.user || !editingTitle.trim()) return;

    // Optimistic update
    const previousTasks = [...tasks];
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, title: editingTitle } : t));
    setEditingTaskId(null);
    setEditingTitle("");

    try {
      const token = await getToken();
      const res = await fetch(`http://localhost:8000/api/${session.user.id}/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...task, title: editingTitle })
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch (err) {
      console.error(err);
      setTasks(previousTasks); // Revert
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await authClient.signIn.email({ email, password, callbackURL: "/" }); }
    catch (err: any) { setAuthError(err.message || "Failed to sign in."); }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await authClient.signUp.email({ email, password, name, callbackURL: "/" }); }
    catch (err: any) { setAuthError(err.message || "Failed to sign up."); }
  };

  // Filter Logic
  const filteredTasks = filterCategory
    ? tasks.filter(t => t.category === filterCategory)
    : tasks;

  const categories = Array.from(new Set(tasks.map(t => t.category).filter(Boolean))) as string[];

  // Loading & Auth Screens (Simplified for brevity as they are same)
  // Loading State
  if (isPending) {
    return (
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <AnimatedBackground />
        <div className="relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              className="w-16 h-16 rounded-full border-4 border-t-purple-500 border-r-indigo-500 border-b-purple-900 border-l-indigo-900 mb-6 shadow-lg shadow-purple-500/20"
            />
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400"
            >
              Loading TaskFlow...
            </motion.h2>
          </motion.div>
        </div>
      </div>
    );
  }
  if (!session) {
    return (
      <>
        <AnimatedBackground />
        <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-white mb-2">TaskFlow</h1>
              <p className="text-white/50">Organize your life, one task at a time</p>
            </div>
            <div className="glass-card p-8">
              <div className="flex mb-6 bg-white/5 rounded-xl p-1">
                <button onClick={() => setIsSignUp(false)} className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all ${!isSignUp ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-lg' : 'text-white/60 hover:text-white'}`}>Sign In</button>
                <button onClick={() => setIsSignUp(true)} className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all ${isSignUp ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-lg' : 'text-white/60 hover:text-white'}`}>Sign Up</button>
              </div>
              <form onSubmit={isSignUp ? handleSignUp : handleSignIn} className="space-y-5">
                {isSignUp && <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none input-glow" placeholder="Full Name" />}
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none input-glow" placeholder="Email" required />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none input-glow" placeholder="Password" required />
                {authError && <p className="text-red-400 text-sm">{authError}</p>}
                <button type="submit" className="w-full py-4 btn-gradient rounded-xl text-white font-semibold text-lg shadow-lg"> {isSignUp ? 'Create Account' : 'Sign In'} </button>
              </form>
            </div>
          </motion.div>
        </div>
      </>
    );
  }

  const completedCount = tasks.filter(t => t.completed).length;

  return (
    <div className="relative min-h-screen">
      <AnimatedBackground />
      <main className="min-h-screen p-6 md:p-10 relative z-10">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white">My Tasks</h1>
              <p className="text-white/50 text-sm">{completedCount} of {tasks.length} completed</p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/chat" className="px-4 py-2 text-sm bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white transition-all flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                AI Chat
              </Link>
              <button onClick={() => authClient.signOut()} className="text-white/60 hover:text-red-400 text-sm">Sign Out</button>
            </div>
          </header>

          {/* New Task Form */}
          <div className="glass-card p-6 mb-8">
            <form onSubmit={handleCreateTask} className="space-y-4">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="What do you need to do?"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none input-glow"
              />
              <div className="flex flex-wrap gap-3">
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none"
                />
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none option:text-black"
                >
                  <option value="high" className="text-black">High Priority</option>
                  <option value="medium" className="text-black">Medium Priority</option>
                  <option value="low" className="text-black">Low Priority</option>
                </select>
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Category (e.g. Work)"
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none"
                />
                <button type="submit" disabled={loading} className="px-6 py-2 btn-gradient rounded-lg text-white font-medium ml-auto">Add Task</button>
              </div>
            </form>
          </div>

          {/* Filters */}
          {categories.length > 0 && (
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
              <button
                onClick={() => setFilterCategory(null)}
                className={`px-3 py-1 rounded-full text-sm border transition-all ${!filterCategory ? 'bg-white text-black border-white' : 'text-white/60 border-white/20 hover:border-white/50'}`}
              >
                All
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`px-3 py-1 rounded-full text-sm border transition-all ${filterCategory === cat ? 'bg-white text-black border-white' : 'text-white/60 border-white/20 hover:border-white/50'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Task List */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredTasks.map(t => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                <AnimatePresence>
                  {filteredTasks.map((task) => (
                    <SortableTaskItem
                      key={task.id}
                      task={task}
                      onToggle={handleToggleComplete}
                      onDelete={handleDeleteTask}
                      onEdit={(t: Task) => { setEditingTaskId(t.id); setEditingTitle(t.title); }}
                      isEditing={editingTaskId === task.id}
                      editingTitle={editingTitle}
                      setEditingTitle={setEditingTitle}
                      onSave={handleUpdateTask}
                      onCancel={cancelEditing}
                    />
                  ))}
                </AnimatePresence>
                {filteredTasks.length === 0 && (
                  <div className="text-center py-10 text-white/40">No tasks found.</div>
                )}
              </div>
            </SortableContext>
          </DndContext>

        </div>
      </main>
    </div>
  );
}
