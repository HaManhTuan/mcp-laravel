#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  TextContent,
  Tool,
  Resource,
} from "@modelcontextprotocol/sdk/types.js";
import { exec } from "child_process";
import { promisify } from "util";
import { RedisService, type RedisConfig } from "./services/redis.service.js";

const execAsync = promisify(exec);

interface LaravelConfig {
  containerName: string;
  projectPath: string;
  dbHost: string;
  dbPort: number;
  appPort: number;
}

const laravelConfig: LaravelConfig = {
  containerName: process.env.APP_NAME || "kaipa",
  projectPath: "/var/www",
  dbHost: process.env.DB_HOST || "db",
  dbPort: parseInt(process.env.DB_PORT || "3306"),
  appPort: parseInt(process.env.APP_PORT || "8181"),
};

const redisConfig: RedisConfig = {
  host: process.env.REDIS_HOST || "redis",
  port: parseInt(process.env.REDIS_PORT || "6379"),
  password: process.env.REDIS_PASSWORD === "null" || !process.env.REDIS_PASSWORD ? "null" : process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || "0"),
};

let redisService: RedisService | null = null;

const server = new Server(
  {
    name: "laravel-api-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      resources: {},
      tools: {},
    },
  }
);

// List resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  const resources: Resource[] = [
    {
      uri: "laravel://routes",
      name: "Laravel Routes",
      mimeType: "application/json",
      description: "All API routes in the Laravel application",
    },
    {
      uri: "laravel://models",
      name: "Laravel Models",
      mimeType: "application/json",
      description: "All Eloquent models in the application",
    },
    {
      uri: "laravel://controllers",
      name: "Laravel Controllers",
      mimeType: "application/json",
      description: "All controllers in the application",
    },
    {
      uri: "laravel://config",
      name: "Laravel Config",
      mimeType: "application/json",
      description: "Laravel application configuration",
    },
  ];

  return { resources };
});

// Read resources
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;

  try {
    if (uri === "laravel://routes") {
      const containerName = `${laravelConfig.containerName}_local_php`;
      try {
        const { stdout } = await execAsync(
          `docker exec ${containerName} php artisan route:list --json 2>/dev/null || echo "[]"`
        );

        const text = stdout || "[]";
        return {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text,
            },
          ],
        };
      } catch {
        return {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(
                {
                  message: "Laravel container not running",
                  config: laravelConfig,
                  hint: "Start Docker container to see routes",
                },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    if (uri === "laravel://models") {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                message: "Models endpoint",
                hint: "Models directory: app/Models",
                config: laravelConfig,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    if (uri === "laravel://controllers") {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                message: "Controllers endpoint",
                hint: "Controllers directory: app/Http/Controllers",
                config: laravelConfig,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    if (uri === "laravel://config") {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(laravelConfig, null, 2),
          },
        ],
      };
    }

    throw new Error(`Unknown resource: ${uri}`);
  } catch (error) {
    throw new Error(
      `Error reading resource ${uri}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
});

// List tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools: Tool[] = [
    {
      name: "get_routes",
      description: "Retrieve all routes from the Laravel API",
      inputSchema: {
        type: "object" as const,
        properties: {
          method: {
            type: "string",
            description:
              "Filter by HTTP method (GET, POST, PUT, DELETE, PATCH)",
          },
          path: {
            type: "string",
            description: "Filter routes by path pattern",
          },
        },
      },
    },
    {
      name: "artisan_command",
      description: "Execute an Artisan command in the Laravel container",
      inputSchema: {
        type: "object" as const,
        properties: {
          command: {
            type: "string",
            description:
              "Artisan command to execute (e.g., 'migrate', 'seed', 'list')",
          },
          args: {
            type: "array",
            items: { type: "string" },
            description: "Additional arguments for the command",
          },
        },
        required: ["command"],
      },
    },
    {
      name: "get_models",
      description: "Get list of Eloquent models from the application",
      inputSchema: {
        type: "object" as const,
        properties: {},
      },
    },
    {
      name: "get_config",
      description: "Get Laravel configuration",
      inputSchema: {
        type: "object" as const,
        properties: {
          key: {
            type: "string",
            description: "Configuration key (e.g., 'database', 'cache')",
          },
        },
      },
    },
    {
      name: "redis_get",
      description: "Get a value from Redis cache",
      inputSchema: {
        type: "object" as const,
        properties: {
          key: {
            type: "string",
            description: "Redis key to retrieve",
          },
        },
        required: ["key"],
      },
    },
    {
      name: "redis_set",
      description: "Set a value in Redis cache",
      inputSchema: {
        type: "object" as const,
        properties: {
          key: {
            type: "string",
            description: "Redis key",
          },
          value: {
            type: "string",
            description: "Value to store",
          },
          ttl: {
            type: "number",
            description: "Time to live in seconds (optional)",
          },
        },
        required: ["key", "value"],
      },
    },
    {
      name: "redis_delete",
      description: "Delete a key from Redis",
      inputSchema: {
        type: "object" as const,
        properties: {
          key: {
            type: "string",
            description: "Redis key to delete",
          },
        },
        required: ["key"],
      },
    },
    {
      name: "redis_keys",
      description: "Find keys in Redis matching a pattern",
      inputSchema: {
        type: "object" as const,
        properties: {
          pattern: {
            type: "string",
            description: "Pattern to match (e.g., 'cache:*')",
          },
        },
        required: ["pattern"],
      },
    },
    {
      name: "redis_exists",
      description: "Check if a key exists in Redis",
      inputSchema: {
        type: "object" as const,
        properties: {
          key: {
            type: "string",
            description: "Redis key to check",
          },
        },
        required: ["key"],
      },
    },
    {
      name: "redis_flush_db",
      description: "Clear all data in current Redis database",
      inputSchema: {
        type: "object" as const,
        properties: {},
      },
    },
  ];

  return { tools };
});

// Call tools
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const toolName = request.params.name;
  const toolInput = request.params.arguments as Record<string, unknown>;

  const containerName = `${laravelConfig.containerName}_local_php`;

  const createErrorContent = (error: unknown): TextContent[] => [
    {
      type: "text" as const,
      text: `Error: ${error instanceof Error ? error.message : String(error)}`,
    },
  ];

  try {
    if (toolName === "get_routes") {
      try {
        const { stdout } = await execAsync(
          `docker exec ${containerName} php artisan route:list --json`
        );
        let routes = JSON.parse(stdout);

        if (toolInput.method) {
          routes = routes.filter(
            (r: Record<string, string>) =>
              r.method && r.method.includes(toolInput.method as string)
          );
        }

        if (toolInput.path) {
          routes = routes.filter(
            (r: Record<string, string>) =>
              r.uri && r.uri.includes(toolInput.path as string)
          );
        }

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(routes, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "artisan_command") {
      try {
        const args = toolInput.args
          ? (toolInput.args as string[]).join(" ")
          : "";
        const fullCommand = `${toolInput.command} ${args}`.trim();
        const { stdout, stderr } = await execAsync(
          `docker exec ${containerName} php artisan ${fullCommand}`
        );

        return {
          content: [
            {
              type: "text" as const,
              text: stdout || stderr || "Command executed successfully",
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "get_models") {
      try {
        const { stdout } = await execAsync(
          `docker exec ${containerName} find /var/www/app/Models -name "*.php" -type f 2>/dev/null | xargs basename -a | sed 's/\\.php//' || echo ""`
        );

        const models = stdout
          .split("\n")
          .filter((m) => m.trim())
          .sort();

        return {
          content: [
            {
              type: "text" as const,
              text: `Found ${models.length} models:\n\n${models.join("\n")}`,
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "get_config") {
      const key = toolInput.key || "app";
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                config: key,
                data: laravelConfig,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    // Redis tools
    if (toolName === "redis_get") {
      if (!redisService?.isReady()) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis service not available",
            },
          ],
        };
      }

      try {
        const value = await redisService.get(toolInput.key as string);
        return {
          content: [
            {
              type: "text" as const,
              text: value || `Key "${toolInput.key}" not found in Redis`,
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "redis_set") {
      if (!redisService?.isReady()) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis service not available",
            },
          ],
        };
      }

      try {
        await redisService.set(
          toolInput.key as string,
          toolInput.value as string,
          toolInput.ttl as number | undefined
        );
        const ttlInfo = toolInput.ttl
          ? ` (TTL: ${toolInput.ttl}s)`
          : " (no expiry)";
        return {
          content: [
            {
              type: "text" as const,
              text: `Successfully set Redis key: ${toolInput.key}${ttlInfo}`,
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "redis_delete") {
      if (!redisService?.isReady()) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis service not available",
            },
          ],
        };
      }

      try {
        const deleted = await redisService.delete(toolInput.key as string);
        return {
          content: [
            {
              type: "text" as const,
              text:
                deleted > 0
                  ? `Successfully deleted ${deleted} key(s) from Redis`
                  : `Key "${toolInput.key}" not found in Redis`,
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "redis_keys") {
      if (!redisService?.isReady()) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis service not available",
            },
          ],
        };
      }

      try {
        const keys = await redisService.keys(toolInput.pattern as string);
        return {
          content: [
            {
              type: "text" as const,
              text:
                keys.length > 0
                  ? `Found ${keys.length} keys:\n\n${keys.join("\n")}`
                  : `No keys found matching pattern: ${toolInput.pattern}`,
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "redis_exists") {
      if (!redisService?.isReady()) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis service not available",
            },
          ],
        };
      }

      try {
        const exists = await redisService.exists(toolInput.key as string);
        return {
          content: [
            {
              type: "text" as const,
              text:
                exists > 0
                  ? `Key "${toolInput.key}" exists in Redis`
                  : `Key "${toolInput.key}" does not exist in Redis`,
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    if (toolName === "redis_flush_db") {
      if (!redisService?.isReady()) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis service not available",
            },
          ],
        };
      }

      try {
        await redisService.flushDb();
        return {
          content: [
            {
              type: "text" as const,
              text: "Redis database cleared successfully",
            },
          ],
        };
      } catch (error) {
        return {
          content: createErrorContent(error),
        };
      }
    }

    throw new Error(`Unknown tool: ${toolName}`);
  } catch (error) {
    return {
      content: createErrorContent(error),
    };
  }
});

async function main() {
  // Initialize Redis connection (non-blocking)
  try {
    redisService = new RedisService(redisConfig);
    await redisService.connect();
  } catch (error) {
    console.error("Redis initialization warning:", error);
    // Server continues without Redis
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Laravel MCP server running on stdio");
}

main().catch(console.error);

export { server, laravelConfig, redisService };
