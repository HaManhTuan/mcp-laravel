# MCP Laravel API - Setup Guide (Kaipa)

## Tình trạng hiện tại

MCP Laravel service với **Redis integration** đã được implement hoàn chỉnh. Dưới đây là hướng dẫn setup để kết nối với Cursor.

## 📋 Project Files

```
/var/www/ai-tools/mcp-laravel-api-kaitori/
├── src/
│   ├── server.ts              # MCP server (Laravel + Redis)
│   ├── services/
│   │   └── redis.service.ts   # Redis client wrapper
│   └── index.ts               # Exports
├── dist/                      # Compiled JavaScript
├── .cursor/
│   └── rules.mcp.json         # Cursor MCP configuration
├── docs/
│   └── laravel_setup/         # Your Laravel Docker configs
├── package.json               # Dependencies (redis added)
├── tsconfig.json              # TypeScript config
├── .env.example               # Environment variables template
├── README.md                  # Full documentation
└── SETUP.md                   # This guide
```

## 🚀 Quick Start

### 1. Build (Already Done)
```bash
npm run build
```

### 2. Test MCP Server
```bash
# Start the server
npm start
```

Output should show:
```
Laravel MCP server running on stdio
```

## 🔗 Integration with Cursor

### Option A: Add to Global Cursor Settings

Edit **`~/.cursor/settings.json`** or use Cursor Settings UI:

```json
{
  "mcpServers": {
    "laravel-api": {
      "command": "node",
      "args": ["/var/www/ai-tools/mcp-laravel-api-kaitori/dist/server.js"],
      "env": {
        "APP_NAME": "kaipa",
        "DB_HOST": "db",
        "DB_PORT": "3306",
        "APP_PORT": "8181",
        "REDIS_HOST": "redis",
        "REDIS_PORT": "6379",
        "REDIS_PASSWORD": "null"
      }
    }
  }
}
```

### Option B: Add to Project .cursor Config

File is already at: `.cursor/rules.mcp.json`

## 📦 Available Resources

- `laravel://routes` - Get all API routes
- `laravel://models` - List Eloquent models
- `laravel://controllers` - List controllers
- `laravel://config` - Application config

## 🛠️ Available Tools

### Laravel Tools (4 tools)

1. **get_routes** - List API routes with filtering
2. **artisan_command** - Execute Artisan commands
3. **get_models** - List Eloquent models
4. **get_config** - Get configuration values

### Redis Tools (6 tools)

1. **redis_get** - Retrieve value from cache
   ```
   redis_get({ key: "user:123" })
   ```

2. **redis_set** - Store value with optional TTL
   ```
   redis_set({ key: "user:123", value: "data", ttl: 3600 })
   ```

3. **redis_delete** - Delete keys from cache
   ```
   redis_delete({ key: "user:123" })
   ```

4. **redis_keys** - Find keys by pattern
   ```
   redis_keys({ pattern: "cache:*" })
   ```

5. **redis_exists** - Check if key exists
   ```
   redis_exists({ key: "user:123" })
   ```

6. **redis_flush_db** - Clear all Redis data
   ```
   redis_flush_db({})
   ```

## 🐳 Docker Requirements

Make sure your Laravel Docker containers are running:

```bash
# From your Laravel project directory
docker-compose up -d
```

**Required containers:**
- `kaipa_local_php` - Laravel API
- `kaipa_local_db` - MySQL database
- `kaipa_local_redis` - Redis cache server

Container naming pattern: `{APP_NAME}_{APP_ENV}_{service}`

## 📝 Configuration

### Environment Variables

Create `.env` file (copy from `.env.example`):

```env
# Laravel
APP_NAME=kaipa
APP_ENV=local
APP_PORT=8181
DB_HOST=db
DB_PORT=3306

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=          # Leave empty if no password
```

### Docker Compose Variables

Ensure your `docker-compose.yml` has:

```yaml
services:
  redis:
    image: redis:alpine
    container_name: "${APP_NAME}_${APP_ENV}_redis"
    ports:
      - "${REDIS_EXPOSE_PORT:-6379}:${REDIS_PORT}"
```

## ✅ Verification

To verify everything is working:

1. **Check Docker containers:**
   ```bash
   docker ps | grep kaipa
   ```
   Should show: `kaipa_local_php`, `kaipa_local_db`, `kaipa_local_redis`

2. **Test MCP server:**
   ```bash
   npm start
   ```
   Should show: "Laravel MCP server running on stdio"

3. **In Cursor, test tools:**
   - Use `@laravel://routes` to get all routes
   - Use `redis_get` to retrieve a key
   - Use `redis_set` to cache data

## 🔄 Restart Server

After updating code:
```bash
npm run build
npm start
```

## 🐛 Troubleshooting

### Redis not available
- MCP server continues to work even if Redis is down
- Check: `docker ps | grep redis`
- Error handling is built-in - operations return "service not available"

### Can't connect to Docker containers
```bash
# Check if Docker is running
docker ps

# Check container logs
docker logs kaipa_local_php
docker logs kaipa_local_redis
```

### TypeScript compilation errors
```bash
# Clean build
rm -rf dist/
npm run build
```

### Port conflicts
- Change `APP_PORT` in `.env` if 8181 is taken
- Redis default port: 6379

## 📖 Documentation

- Full tool documentation: See [README.md](./README.md)
- Redis operations guide: See [README.md#redis-tools](./README.md#redis-tools)
- Redis client: [src/services/redis.service.ts](./src/services/redis.service.ts)

## 🎯 Next Steps

1. ✅ Verify Docker containers are running
2. ✅ Add MCP server to Cursor settings
3. ✅ Test with `npm start`
4. ✅ Start using tools in Cursor
5. 📝 Customize as needed

---

**Ready to use!** Your MCP Laravel service with Redis is fully integrated with Cursor. You can now:
- Ask Claude about your Laravel API structure
- Get route information directly
- Execute Artisan commands
- Access model information
- **Manage Redis cache operations**
- **Monitor cache keys and data**

