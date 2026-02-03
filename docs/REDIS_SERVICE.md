# Redis Service Documentation

## Overview

The Redis service provides a TypeScript wrapper around the Node.js Redis client, offering a clean and type-safe interface for cache operations within the MCP Laravel server.

## Location

- Service file: `src/services/redis.service.ts`
- MCP integration: `src/server.ts`

## Features

- ✅ **Auto-connection**: Non-blocking connection on startup
- ✅ **Error handling**: Graceful degradation if Redis is unavailable
- ✅ **Type-safe**: Full TypeScript support
- ✅ **Complete API**: Support for all major Redis operations
- ✅ **TTL support**: Automatic key expiration
- ✅ **Pattern matching**: Find keys with wildcard patterns

## RedisService API

### Constructor
```typescript
const redis = new RedisService({
  host: "localhost",
  port: 6379,
  password: undefined,
  db: 0
});
```

### Connection Methods

#### `connect()`
Establish connection to Redis server (non-blocking).
```typescript
await redis.connect();
```

#### `isReady()`
Check if Redis service is connected and ready.
```typescript
if (redis.isReady()) {
  // Safe to use
}
```

#### `disconnect()`
Close Redis connection gracefully.
```typescript
await redis.disconnect();
```

### String Operations

#### `get(key: string)`
Retrieve a string value.
```typescript
const value = await redis.get("user:123:name");
// Returns: string | null
```

#### `set(key: string, value: string, ttl?: number)`
Store a string value with optional TTL.
```typescript
// Without expiration
await redis.set("user:123:name", "John Doe");

// With 1 hour expiration
await redis.set("user:123:name", "John Doe", 3600);
```

### Key Operations

#### `delete(key: string)`
Delete a key.
```typescript
const deleted = await redis.delete("user:123:name");
// Returns: number of keys deleted
```

#### `exists(key: string)`
Check if key exists.
```typescript
const exists = await redis.exists("user:123:name");
// Returns: 1 if exists, 0 if not
```

#### `keys(pattern: string)`
Find keys matching a pattern.
```typescript
const keys = await redis.keys("user:*");
const keys = await redis.keys("cache:session:*");
// Returns: string[]
```

### Database Operations

#### `flushDb()`
Clear all keys in current database.
```typescript
await redis.flushDb();
```

#### `flushAll()`
Clear all keys in all databases.
```typescript
await redis.flushAll();
```

### Numeric Operations

#### `incr(key: string)`
Increment a numeric value.
```typescript
const counter = await redis.incr("page:visits");
// Returns: number (new value)
```

#### `decr(key: string)`
Decrement a numeric value.
```typescript
const counter = await redis.decr("page:visits");
// Returns: number (new value)
```

### List Operations

#### `lpush(key: string, ...values: string[])`
Add values to the left of a list.
```typescript
const length = await redis.lpush("queue:jobs", "job1", "job2");
// Returns: list length
```

#### `rpush(key: string, ...values: string[])`
Add values to the right of a list.
```typescript
const length = await redis.rpush("queue:jobs", "job1", "job2");
```

#### `lrange(key: string, start: number, stop: number)`
Get range of values from list.
```typescript
const jobs = await redis.lrange("queue:jobs", 0, -1);
// Returns: string[]
```

### Set Operations

#### `sadd(key: string, ...members: string[])`
Add members to a set.
```typescript
const added = await redis.sadd("tags:active", "nodejs", "typescript");
// Returns: number of members added
```

#### `smembers(key: string)`
Get all members from a set.
```typescript
const members = await redis.smembers("tags:active");
// Returns: string[]
```

### Hash Operations

#### `hset(key: string, field: string, value: string)`
Set a field in a hash.
```typescript
const created = await redis.hset("user:123", "name", "John");
// Returns: 1 if new, 0 if updated
```

#### `hget(key: string, field: string)`
Get a field from a hash.
```typescript
const name = await redis.hget("user:123", "name");
// Returns: string | null
```

#### `hgetall(key: string)`
Get all fields and values from a hash.
```typescript
const user = await redis.hgetall("user:123");
// Returns: Record<string, string>
```

## MCP Tools Integration

### Available Tools in Cursor

1. **redis_get** - Get a cached value
   ```
   redis_get({ key: "user:123" })
   ```

2. **redis_set** - Set a cached value
   ```
   redis_set({ key: "user:123", value: "...", ttl: 3600 })
   ```

3. **redis_delete** - Delete a key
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

6. **redis_flush_db** - Clear all data
   ```
   redis_flush_db({})
   ```

## Use Cases

### Session Management
```typescript
// Store session
await redis.set(
  `session:${sessionId}`,
  JSON.stringify(sessionData),
  86400 // 24 hours
);

// Retrieve session
const session = await redis.get(`session:${sessionId}`);
```

### Rate Limiting
```typescript
// Increment request count
const requests = await redis.incr(`ratelimit:user:${userId}`);
// Set expiration on first request
if (requests === 1) {
  await redis.set(`ratelimit:user:${userId}`, "1", 3600);
}
```

### Cache with TTL
```typescript
// Cache API response for 1 hour
await redis.set(
  `api:products:list`,
  JSON.stringify(products),
  3600
);

// Later, retrieve from cache
const cached = await redis.get("api:products:list");
if (cached) {
  const products = JSON.parse(cached);
}
```

### Queues
```typescript
// Add jobs to queue
await redis.rpush("queue:emails", "job1", "job2", "job3");

// Process queue
const job = await redis.lrange("queue:emails", 0, 0);
await redis.delete("queue:emails:" + job[0]);
```

### User Data
```typescript
// Store user profile
await redis.hset("user:123", "name", "John Doe");
await redis.hset("user:123", "email", "john@example.com");
await redis.hset("user:123", "role", "admin");

// Retrieve entire profile
const user = await redis.hgetall("user:123");
```

## Error Handling

All methods throw errors if Redis is not connected:

```typescript
try {
  const value = await redis.get("key");
} catch (error) {
  console.error("Redis error:", error.message);
  // Handle gracefully
}
```

MCP tool handlers include built-in error handling:

```typescript
if (!redisService?.isReady()) {
  return {
    content: [{
      type: "text",
      text: "Redis service not available"
    }]
  };
}
```

## Configuration

Set via environment variables in `.env`:

```env
REDIS_HOST=redis          # Default: redis
REDIS_PORT=6379           # Default: 6379
REDIS_PASSWORD=           # Optional: leave empty if no password
REDIS_DB=0                # Default: 0
```

## Performance Tips

1. **Use TTL wisely**: Always set expiration for temporary data
   ```typescript
   await redis.set(key, value, 3600); // 1 hour
   ```

2. **Batch operations**: Use patterns to find related keys
   ```typescript
   const keys = await redis.keys("user:*:settings");
   ```

3. **Monitor key space**: Regularly check active keys
   ```typescript
   const keys = await redis.keys("*");
   console.log(`Active keys: ${keys.length}`);
   ```

4. **Use hashes for objects**: More efficient than storing JSON strings
   ```typescript
   // Better
   await redis.hset("user:123", "name", "John");
   await redis.hset("user:123", "email", "john@example.com");
   
   // Less efficient
   await redis.set("user:123", JSON.stringify({...}));
   ```

## Troubleshooting

### Connection Issues
```bash
# Check Redis is running
docker ps | grep redis

# Check logs
docker logs kaipa_local_redis

# Verify connection
docker exec kaipa_local_redis redis-cli ping
# Should return: PONG
```

### Can't find keys
- Verify pattern syntax: `*` matches all, `prefix:*` matches prefix
- Check database number: default is 0
- Use Redis CLI to debug:
  ```bash
  docker exec kaipa_local_redis redis-cli
  > KEYS *
  > SELECT 1  # Switch database
  ```

### Memory issues
- Monitor key size: `redis.keys("*")`
- Clear old data: `redis.flushDb()`
- Check memory: `redis-cli INFO memory`

## Best Practices

1. ✅ Always use TTL for temporary data
2. ✅ Check `isReady()` before operations in critical paths
3. ✅ Use hash operations for object storage
4. ✅ Name keys consistently (e.g., `resource:id:field`)
5. ✅ Monitor Redis memory usage
6. ✅ Clear expired data regularly
7. ✅ Use patterns for batch operations
8. ✅ Handle connection failures gracefully
