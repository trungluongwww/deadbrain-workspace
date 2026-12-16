import { z } from "zod";

const task = z.object({
  id: z.string().regex(/^[0-9a-f]{32}$/),
  title: z.string().trim().min(1).max(240),
  deadline: z.int().min(0).max(253402300799999).nullable(),
  done: z.boolean(),
});
export const todoSchema = z.object({
  revision: z.int().nonnegative(),
  tasks: z
    .array(task)
    .refine((tasks) => new Set(tasks.map((t) => t.id)).size === tasks.length),
});
export type Todo = z.infer<typeof task>;
export type TodoList = z.infer<typeof todoSchema>;

export function overdue(task: Todo, now: number) {
  return !task.done && task.deadline !== null && task.deadline <= now;
}

export function monthTasks(tasks: Todo[], month: Date) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const days = Array.from(
    { length: new Date(year, index + 1, 0).getDate() },
    (): Todo[] => [],
  );
  const undated: Todo[] = [];
  for (const task of tasks) {
    if (task.deadline === null) {
      undated.push(task);
      continue;
    }
    const date = new Date(task.deadline);
    if (date.getFullYear() === year && date.getMonth() === index)
      days[date.getDate() - 1].push(task);
  }
  for (const day of days) day.sort((a, b) => a.deadline! - b.deadline!);
  return { days, undated };
}
