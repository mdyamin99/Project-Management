import { Project } from "../models/project.model.js";
import { Task } from "../models/task.model.js";

export type DashboardActivity = {
  title: string;
  description: string;
  at: string; // ISO date
};

export type DashboardSummary = {
  stats: {
    projects: number;
    tasks: number;
    completed: number;
    teamMembers: number;
  };
  progress: {
    percent: number;
    completed: number;
    total: number;
  };
  activities: DashboardActivity[];
};

export const getDashboardSummary = async (
  userId: string,
): Promise<DashboardSummary> => {
  const projects: any[] = await Project.find({
    $or: [{ owner: userId }, { members: userId }],
  })
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);

  const memberSet = new Set<string>();
  for (const p of projects) {
    memberSet.add(String(p.owner));
    for (const m of p.members || []) memberSet.add(String(m));
  }

  const [totalTasks, completedTasks, recentProjects, recentTasks]: any[] =
    await Promise.all([
      projectIds.length
        ? Task.countDocuments({ project: { $in: projectIds } })
        : 0,
      projectIds.length
        ? Task.countDocuments({
            project: { $in: projectIds },
            status: "DONE",
          })
        : 0,
      Project.find({ _id: { $in: projectIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Task.find({ project: { $in: projectIds } })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("title status project createdAt updatedAt")
        .populate("project", "name")
        .lean(),
    ]);

  const activities: DashboardActivity[] = [];

  for (const p of recentProjects) {
    activities.push({
      title: "Project created",
      description: `"${p.name}" was added to your workspace.`,
      at: new Date(p.createdAt).toISOString(),
    });
  }

  for (const t of recentTasks) {
    const projectName = t.project?.name || "a project";
    const isNew =
      new Date(t.createdAt).getTime() === new Date(t.updatedAt).getTime();

    let title = "Task updated";
    if (t.status === "DONE") title = "Task completed";
    else if (isNew) title = "Task created";

    activities.push({
      title,
      description: `"${t.title}" · ${projectName}`,
      at: new Date(t.updatedAt).toISOString(),
    });
  }

  activities.sort((a, b) => +new Date(b.at) - +new Date(a.at));

  const percent =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    stats: {
      projects: projects.length,
      tasks: totalTasks,
      completed: completedTasks,
      teamMembers: memberSet.size,
    },
    progress: {
      percent,
      completed: completedTasks,
      total: totalTasks,
    },
    activities: activities.slice(0, 6),
  };
};
