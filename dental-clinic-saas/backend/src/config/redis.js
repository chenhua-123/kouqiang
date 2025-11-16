const redis = require('redis');
require('dotenv').config();

// 创建Redis客户端
const redisClient = redis.createClient({
    socket: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT || 6379
    },
    password: process.env.REDIS_PASSWORD,
    database: process.env.REDIS_DB || 0
});

redisClient.on('connect', () => {
    console.log('✅ Redis连接成功');
});

redisClient.on('error', (err) => {
    console.error('❌ Redis连接错误:', err.message);
});

// 连接Redis
redisClient.connect().catch(console.error);

module.exports = redisClient;
