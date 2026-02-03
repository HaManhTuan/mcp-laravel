import { createClient, RedisClientType } from "redis";

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
}

export class RedisService {
  private client: RedisClientType | null = null;
  private config: RedisConfig;
  private isConnected: boolean = false;

  constructor(config: RedisConfig) {
    this.config = config;
  }

  async connect(): Promise<void> {
    try {
      this.client = createClient({
        socket: {
          host: this.config.host,
          port: this.config.port,
        },
        password: (this.config.password && this.config.password !== "null") ? this.config.password : undefined,
      });

      this.client.on("error", (err) => {
        console.error("Redis Client Error:", err);
      });

      this.client.on("connect", () => {
        console.error("Redis connected successfully");
        this.isConnected = true;
      });

      await this.client.connect();
    } catch (error) {
      console.error("Failed to connect to Redis:", error);
      this.isConnected = false;
    }
  }

  isReady(): boolean {
    return this.isConnected && this.client !== null;
  }

  async get(key: string): Promise<string | null> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.get(key);
  }

  async set(
    key: string,
    value: string,
    ttl?: number
  ): Promise<string | null> {
    if (!this.client) throw new Error("Redis not connected");
    if (ttl) {
      return await this.client.setEx(key, ttl, value);
    } else {
      return await this.client.set(key, value);
    }
  }

  async delete(key: string): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.del(key);
  }

  async exists(key: string): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.exists(key);
  }

  async keys(pattern: string): Promise<string[]> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.keys(pattern);
  }

  async flushAll(): Promise<string> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.flushAll();
  }

  async flushDb(): Promise<string> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.flushDb();
  }

  async incr(key: string): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.incr(key);
  }

  async decr(key: string): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.decr(key);
  }

  async lpush(key: string, ...values: string[]): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.lPush(key, values);
  }

  async rpush(key: string, ...values: string[]): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.rPush(key, values);
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.lRange(key, start, stop);
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.sAdd(key, members);
  }

  async smembers(key: string): Promise<string[]> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.sMembers(key);
  }

  async hset(key: string, field: string, value: string): Promise<number> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.hSet(key, field, value);
  }

  async hget(key: string, field: string): Promise<string | null> {
    if (!this.client) throw new Error("Redis not connected");
    const result = await this.client.hGet(key, field);
    return result || null;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    if (!this.client) throw new Error("Redis not connected");
    return await this.client.hGetAll(key);
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.isConnected = false;
      console.error("Redis disconnected");
    }
  }
}
