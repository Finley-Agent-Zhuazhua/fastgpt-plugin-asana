import { createToolHandler, defineToolSet } from "@fastgpt-plugin/sdk-factory";
import {
  addComment,
  createProject,
  createTask,
  getProject,
  getTask,
  listProjects,
  listStories,
  listTasks,
  listUsers,
  searchTasks,
  updateTask,
} from "./src/operations";
import {
  addCommentInputSchema,
  createProjectInputSchema,
  createTaskInputSchema,
  entityOutputSchema,
  getProjectInputSchema,
  getTaskInputSchema,
  listOutputSchema,
  listProjectsInputSchema,
  listStoriesInputSchema,
  listTasksInputSchema,
  listUsersInputSchema,
  searchTasksInputSchema,
  secretSchema,
  updateTaskInputSchema,
  type AsanaSecrets,
} from "./src/schemas";

function requireSecrets(secrets: AsanaSecrets | undefined): AsanaSecrets {
  if (!secrets?.accessToken?.trim()) throw new Error("Asana accessToken secret is required");
  return secrets;
}

const listProjectsHandler = createToolHandler({ inputSchema: listProjectsInputSchema, outputSchema: listOutputSchema, secretSchema, handler: async (input, ctx) => listProjects({ ...input, ...requireSecrets(ctx.secrets) }) });
const getProjectHandler = createToolHandler({ inputSchema: getProjectInputSchema, outputSchema: entityOutputSchema, secretSchema, handler: async (input, ctx) => getProject({ ...input, ...requireSecrets(ctx.secrets) }) });
const createProjectHandler = createToolHandler({ inputSchema: createProjectInputSchema, outputSchema: entityOutputSchema, secretSchema, handler: async (input, ctx) => createProject({ ...input, ...requireSecrets(ctx.secrets) }) });
const listTasksHandler = createToolHandler({ inputSchema: listTasksInputSchema, outputSchema: listOutputSchema, secretSchema, handler: async (input, ctx) => listTasks({ ...input, ...requireSecrets(ctx.secrets) }) });
const getTaskHandler = createToolHandler({ inputSchema: getTaskInputSchema, outputSchema: entityOutputSchema, secretSchema, handler: async (input, ctx) => getTask({ ...input, ...requireSecrets(ctx.secrets) }) });
const createTaskHandler = createToolHandler({ inputSchema: createTaskInputSchema, outputSchema: entityOutputSchema, secretSchema, handler: async (input, ctx) => createTask({ ...input, ...requireSecrets(ctx.secrets) }) });
const updateTaskHandler = createToolHandler({ inputSchema: updateTaskInputSchema, outputSchema: entityOutputSchema, secretSchema, handler: async (input, ctx) => updateTask({ ...input, ...requireSecrets(ctx.secrets) }) });
const listStoriesHandler = createToolHandler({ inputSchema: listStoriesInputSchema, outputSchema: listOutputSchema, secretSchema, handler: async (input, ctx) => listStories({ ...input, ...requireSecrets(ctx.secrets) }) });
const addCommentHandler = createToolHandler({ inputSchema: addCommentInputSchema, outputSchema: entityOutputSchema, secretSchema, handler: async (input, ctx) => addComment({ ...input, ...requireSecrets(ctx.secrets) }) });
const listUsersHandler = createToolHandler({ inputSchema: listUsersInputSchema, outputSchema: listOutputSchema, secretSchema, handler: async (input, ctx) => listUsers({ ...input, ...requireSecrets(ctx.secrets) }) });
const searchTasksHandler = createToolHandler({ inputSchema: searchTasksInputSchema, outputSchema: listOutputSchema, secretSchema, handler: async (input, ctx) => searchTasks({ ...input, ...requireSecrets(ctx.secrets) }) });

export default defineToolSet({
  manifest: {
    pluginId: "asana",
    name: { en: "Asana", "zh-CN": "Asana" },
    description: {
      en: "Manage Asana projects, tasks, comments, and workspace users.",
      "zh-CN": "管理 Asana 项目、任务、评论和工作区用户。",
    },
    version: "0.1.0",
    versionDescription: {
      en: "Initial Asana project and task management tools.",
      "zh-CN": "初始 Asana 项目和任务管理工具。",
    },
    toolDescription: "Use an Asana personal access token to read and update projects, tasks, comments, and users.",
    tutorialUrl: "https://developers.asana.com/docs",
    tags: ["tools", "productivity"],
    permission: [],
  },
  secretSchema,
  children: [
    { id: "listProjects", name: { en: "List Projects", "zh-CN": "查询项目" }, description: { en: "List projects in an Asana workspace.", "zh-CN": "查询 Asana 工作区项目。" }, toolDescription: "List workspace projects with pagination.", handler: listProjectsHandler },
    { id: "getProject", name: { en: "Get Project", "zh-CN": "读取项目" }, description: { en: "Read one Asana project.", "zh-CN": "读取一个 Asana 项目。" }, toolDescription: "Retrieve an Asana project by GID.", handler: getProjectHandler },
    { id: "createProject", name: { en: "Create Project", "zh-CN": "创建项目" }, description: { en: "Create an Asana project.", "zh-CN": "创建 Asana 项目。" }, toolDescription: "Create a project in a workspace.", handler: createProjectHandler },
    { id: "listTasks", name: { en: "List Tasks", "zh-CN": "查询任务" }, description: { en: "List tasks in an Asana project.", "zh-CN": "查询 Asana 项目任务。" }, toolDescription: "List project tasks with completed-task filtering and pagination.", handler: listTasksHandler },
    { id: "getTask", name: { en: "Get Task", "zh-CN": "读取任务" }, description: { en: "Read one Asana task.", "zh-CN": "读取一个 Asana 任务。" }, toolDescription: "Retrieve an Asana task by GID.", handler: getTaskHandler },
    { id: "createTask", name: { en: "Create Task", "zh-CN": "创建任务" }, description: { en: "Create an Asana task.", "zh-CN": "创建 Asana 任务。" }, toolDescription: "Create and optionally assign a task in a project.", handler: createTaskHandler },
    { id: "updateTask", name: { en: "Update Task", "zh-CN": "更新任务" }, description: { en: "Update an Asana task.", "zh-CN": "更新 Asana 任务。" }, toolDescription: "Update task name, notes, assignee, due date, or completion state.", handler: updateTaskHandler },
    { id: "listStories", name: { en: "List Comments", "zh-CN": "查询评论" }, description: { en: "List comments and stories on an Asana task.", "zh-CN": "查询 Asana 任务评论和动态。" }, toolDescription: "List task stories, including comments.", handler: listStoriesHandler },
    { id: "addComment", name: { en: "Add Comment", "zh-CN": "添加评论" }, description: { en: "Add a comment to an Asana task.", "zh-CN": "向 Asana 任务添加评论。" }, toolDescription: "Create a comment story on a task.", handler: addCommentHandler },
    { id: "listUsers", name: { en: "List Users", "zh-CN": "查询成员" }, description: { en: "List users in an Asana workspace.", "zh-CN": "查询 Asana 工作区成员。" }, toolDescription: "List workspace users for assignee selection.", handler: listUsersHandler },
    { id: "searchTasks", name: { en: "Search Tasks", "zh-CN": "搜索任务" }, description: { en: "Search tasks in an Asana workspace.", "zh-CN": "搜索 Asana 工作区任务。" }, toolDescription: "Search workspace tasks by text.", handler: searchTasksHandler },
  ],
});
