import type { InputSchemaMetaType, OutputSchemaMetaType, SecretSchemaMetaType } from "@fastgpt-plugin/sdk-factory";
import z from "zod";

const text = (title: string, description: string, max = 1024) =>
  z.string().min(1).max(max).meta({ title, description, toolDescription: description } satisfies InputSchemaMetaType);

const gid = (title: string, description: string) => text(title, description, 128);
const limit = z.number().int().min(1).max(100).default(25).meta({
  title: "Limit",
  description: "Maximum number of records to return (1-100).",
  toolDescription: "Maximum records to return.",
} satisfies InputSchemaMetaType);
const offset = z.string().min(1).max(512).optional().meta({
  title: "Page Offset",
  description: "Asana pagination offset returned by the previous request.",
  toolDescription: "Pagination offset from the previous page.",
} satisfies InputSchemaMetaType);
const dueOn = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.").meta({
  title: "Due Date",
  description: "Task due date in YYYY-MM-DD format.",
  toolDescription: "Task due date.",
} satisfies InputSchemaMetaType);

export const secretSchema = z.object({
  accessToken: z.string().min(1).max(2048).meta({
    title: "Asana Personal Access Token",
    description: "Asana personal access token. Store it as a FastGPT secret; never put it in task input or source code.",
    isSecret: true,
  } satisfies SecretSchemaMetaType),
});

export const listProjectsInputSchema = z.object({
  workspaceGid: gid("Workspace GID", "Asana workspace identifier to list projects from."),
  archived: z.boolean().default(false).meta({
    title: "Include Archived Projects",
    description: "Whether to include archived projects.",
    toolDescription: "Include archived projects.",
  } satisfies InputSchemaMetaType),
  limit,
  offset,
});

export const getProjectInputSchema = z.object({ projectGid: gid("Project GID", "Asana project identifier.") });

export const createProjectInputSchema = z.object({
  workspaceGid: gid("Workspace GID", "Workspace where the project will be created."),
  name: text("Project Name", "Name of the new Asana project."),
  notes: text("Notes", "Optional project notes.", 10000).optional(),
  archived: z.boolean().default(false).meta({
    title: "Archived",
    description: "Create the project in archived state.",
    toolDescription: "Create as archived.",
  } satisfies InputSchemaMetaType),
});

export const listTasksInputSchema = z.object({
  projectGid: gid("Project GID", "Asana project whose tasks should be listed."),
  includeCompleted: z.boolean().default(false).meta({
    title: "Include Completed",
    description: "Whether completed tasks should be included.",
    toolDescription: "Include completed tasks.",
  } satisfies InputSchemaMetaType),
  limit,
  offset,
});

export const getTaskInputSchema = z.object({ taskGid: gid("Task GID", "Asana task identifier.") });

export const createTaskInputSchema = z.object({
  projectGid: gid("Project GID", "Project that will contain the new task."),
  name: text("Task Name", "Name of the new task."),
  notes: text("Notes", "Optional task description.", 10000).optional(),
  assigneeGid: gid("Assignee GID", "Optional Asana user identifier to assign.").optional(),
  dueOn: dueOn.optional(),
});

export const updateTaskInputSchema = z.object({
  taskGid: gid("Task GID", "Task to update."),
  name: text("Task Name", "Replacement task name.").optional(),
  notes: text("Notes", "Replacement task description.", 10000).optional(),
  assigneeGid: gid("Assignee GID", "Asana user identifier to assign.").optional(),
  dueOn: dueOn.optional(),
  completed: z.boolean().optional().meta({
    title: "Completed",
    description: "Set whether the task is completed.",
    toolDescription: "Task completion state.",
  } satisfies InputSchemaMetaType),
}).refine((value) => Object.keys(value).length > 1, "Provide at least one task field to update.");

export const listStoriesInputSchema = z.object({
  taskGid: gid("Task GID", "Task whose comments and stories should be listed."),
  limit,
  offset,
});

export const addCommentInputSchema = z.object({
  taskGid: gid("Task GID", "Task to receive the comment."),
  text: text("Comment", "Comment text to add to the task.", 10000),
});

export const listUsersInputSchema = z.object({
  workspaceGid: gid("Workspace GID", "Workspace whose users should be listed."),
  activeOnly: z.boolean().default(true).meta({
    title: "Active Users Only",
    description: "Whether to return only active workspace users.",
    toolDescription: "Return only active users.",
  } satisfies InputSchemaMetaType),
  limit,
  offset,
});

export const searchTasksInputSchema = z.object({
  workspaceGid: gid("Workspace GID", "Workspace to search."),
  text: text("Search Text", "Text to search for in tasks."),
  limit,
  offset,
});

const success = z.literal(true).meta({ title: "Success" } satisfies OutputSchemaMetaType);
const object = z.record(z.string(), z.unknown());
const pageOutput = z.object({
  success,
  items: z.array(object),
  hasMore: z.boolean(),
  nextPageOffset: z.string().optional(),
});

export const entityOutputSchema = z.object({ success, data: object });
export const listOutputSchema = pageOutput;

export type AsanaSecrets = z.output<typeof secretSchema>;
export type ListProjectsInput = z.output<typeof listProjectsInputSchema>;
export type GetProjectInput = z.output<typeof getProjectInputSchema>;
export type CreateProjectInput = z.output<typeof createProjectInputSchema>;
export type ListTasksInput = z.output<typeof listTasksInputSchema>;
export type GetTaskInput = z.output<typeof getTaskInputSchema>;
export type CreateTaskInput = z.output<typeof createTaskInputSchema>;
export type UpdateTaskInput = z.output<typeof updateTaskInputSchema>;
export type ListStoriesInput = z.output<typeof listStoriesInputSchema>;
export type AddCommentInput = z.output<typeof addCommentInputSchema>;
export type ListUsersInput = z.output<typeof listUsersInputSchema>;
export type SearchTasksInput = z.output<typeof searchTasksInputSchema>;
export type EntityOutput = z.output<typeof entityOutputSchema>;
export type ListOutput = z.output<typeof listOutputSchema>;
