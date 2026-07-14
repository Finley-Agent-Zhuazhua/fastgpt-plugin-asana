import type {
  AsanaSecrets,
  CreateProjectInput,
  CreateTaskInput,
  ListProjectsInput,
  ListStoriesInput,
  ListTasksInput,
  ListUsersInput,
  SearchTasksInput,
  UpdateTaskInput,
} from "./schemas";

export const ASANA_API_URL = "https://app.asana.com/api/1.0";

type JsonObject = Record<string, unknown>;
type ResponseData = { payload: unknown; status: number; headers: Headers };
type RequestOptions = {
  method?: "GET" | "POST" | "PUT";
  query?: Array<[string, string | number | boolean | undefined]>;
  body?: unknown;
};

export class AsanaClient {
  constructor(
    private readonly secrets: AsanaSecrets,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly baseUrl = ASANA_API_URL,
  ) {
    if (!secrets.accessToken.trim()) throw new Error("Asana accessToken secret is required");
    validateBaseUrl(baseUrl);
  }

  listProjects(input: ListProjectsInput) {
    return this.request("projects", {
      query: [
        ["workspace", input.workspaceGid],
        ["archived", input.archived],
        ["limit", input.limit],
        ["offset", input.offset],
      ],
    });
  }

  getProject(projectGid: string) {
    return this.request(["projects", projectGid]);
  }

  createProject(input: CreateProjectInput) {
    return this.request("projects", {
      method: "POST",
      body: {
        data: {
          name: input.name,
          workspace: input.workspaceGid,
          ...(input.notes ? { notes: input.notes } : {}),
          ...(input.archived ? { archived: true } : {}),
        },
      },
    });
  }

  listTasks(input: ListTasksInput) {
    return this.request(["projects", input.projectGid, "tasks"], {
      query: [
        ["completed_since", input.includeCompleted ? undefined : "now"],
        ["limit", input.limit],
        ["offset", input.offset],
      ],
    });
  }

  getTask(taskGid: string) {
    return this.request(["tasks", taskGid]);
  }

  createTask(input: CreateTaskInput) {
    return this.request("tasks", {
      method: "POST",
      body: {
        data: {
          name: input.name,
          projects: [input.projectGid],
          ...(input.notes ? { notes: input.notes } : {}),
          ...(input.assigneeGid ? { assignee: input.assigneeGid } : {}),
          ...(input.dueOn ? { due_on: input.dueOn } : {}),
        },
      },
    });
  }

  updateTask(input: UpdateTaskInput) {
    const { taskGid, name, notes, assigneeGid, dueOn, completed } = input;
    return this.request(["tasks", taskGid], {
      method: "PUT",
      body: {
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(notes !== undefined ? { notes } : {}),
          ...(assigneeGid !== undefined ? { assignee: assigneeGid } : {}),
          ...(dueOn !== undefined ? { due_on: dueOn } : {}),
          ...(completed !== undefined ? { completed } : {}),
        },
      },
    });
  }

  listStories(input: ListStoriesInput) {
    return this.request(["tasks", input.taskGid, "stories"], {
      query: [["limit", input.limit], ["offset", input.offset]],
    });
  }

  addComment(input: { taskGid: string; text: string }) {
    return this.request(["tasks", input.taskGid, "stories"], {
      method: "POST",
      body: { data: { text: input.text } },
    });
  }

  listUsers(input: ListUsersInput) {
    return this.request(["workspaces", input.workspaceGid, "users"], {
      query: [
        ["offset", input.offset],
        ["limit", input.limit],
        ["opt_fields", input.activeOnly ? "name,email,photo,workspaces" : "name,email,photo,workspaces,deleted"],
      ],
    });
  }

  searchTasks(input: SearchTasksInput) {
    return this.request(["workspaces", input.workspaceGid, "tasks", "search"], {
      query: [["text", input.text], ["limit", input.limit], ["offset", input.offset]],
    });
  }

  private async request(path: string | string[], options: RequestOptions = {}): Promise<ResponseData> {
    const segments = Array.isArray(path) ? path : [path];
    const url = new URL(segments.map(encodeURIComponent).join("/"), `${this.baseUrl.replace(/\/+$/, "")}/`);
    for (const [key, value] of options.query ?? []) {
      if (value !== undefined && value !== "") url.searchParams.append(key, String(value));
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Bearer ${this.secrets.accessToken}`,
    };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";

    const response = await this.fetchFn(url, {
      method: options.method ?? "GET",
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    const payload = await parseJson(response, url.pathname);
    if (!response.ok) {
      throw new Error(`Asana ${options.method ?? "GET"} ${url.pathname} failed: ${errorMessage(payload, response.statusText)}`);
    }
    return { payload, headers: response.headers, status: response.status };
  }
}

function validateBaseUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Asana base URL must be a valid HTTP(S) URL");
  }
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.search || url.hash) {
    throw new Error("Asana base URL must be an HTTP(S) URL without credentials, query parameters, or fragments");
  }
}

async function parseJson(response: Response, path: string): Promise<unknown> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`Invalid JSON from Asana ${path}`);
  }
}

function errorMessage(value: unknown, fallback: string) {
  if (value && typeof value === "object") {
    const record = value as JsonObject;
    if (typeof record.message === "string" && record.message) return record.message;
    if (Array.isArray(record.errors)) {
      const messages = record.errors
        .map((error) => (error && typeof error === "object" && typeof (error as JsonObject).message === "string" ? (error as JsonObject).message : undefined))
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(", ");
    }
  }
  return fallback || "request failed";
}
