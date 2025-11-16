const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// 导入配置
const db = require('./src/config/database');
const redisClient = require('./src/config/redis');

// 导入路由
const routes = require('./src/routes');

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// 中间件配置
// ============================================

// 安全头
app.use(helmet());

// CORS配置
app.use(cors({
    origin: process.env.NODE_ENV === 'production'
        ? [process.env.ADMIN_WEB_URL, process.env.SUPER_ADMIN_WEB_URL]
        : '*',
    credentials: true
}));

// 请求体解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 压缩响应
app.use(compression());

// 请求日志
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(
            `[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} - ${duration}ms`
        );
    });
    next();
});

// 速率限制
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 100, // 限制100个请求
    message: {
        success: false,
        message: '请求过于频繁，请稍后再试'
    }
});

app.use('/api/', limiter);

// ============================================
// 路由配置
// ============================================

app.use('/api', routes);

// 根路径
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: '口腔医院SaaS系统API',
        version: '1.0.0',
        docs: '/api/health'
    });
});

// ============================================
// 错误处理
// ============================================

// 404错误处理
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: '接口不存在'
    });
});

// 全局错误处理
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || '服务器内部错误',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// ============================================
// 定时任务
// ============================================

const schedule = require('node-schedule');
const subscriptionService = require('./src/services/subscriptionService');

// 每天凌晨1点检查过期订阅
schedule.scheduleJob('0 1 * * *', async () => {
    console.log('执行定时任务：检查过期订阅');
    try {
        const result = await subscriptionService.checkExpiredSubscriptions();
        console.log(`过期订阅检查完成，处理了 ${result.expiredCount} 个租户`);
    } catch (error) {
        console.error('检查过期订阅失败:', error);
    }
});

// 每天早上8点处理自动续费
schedule.scheduleJob('0 8 * * *', async () => {
    console.log('执行定时任务：处理自动续费');
    try {
        const results = await subscriptionService.processAutoRenew();
        console.log(`自动续费处理完成，处理了 ${results.length} 个订阅`);
    } catch (error) {
        console.error('自动续费处理失败:', error);
    }
});

// ============================================
// 启动服务器
// ============================================

app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚀 口腔医院SaaS系统后端服务启动成功');
    console.log('='.repeat(50));
    console.log(`📡 服务地址: http://localhost:${PORT}`);
    console.log(`🌍 运行环境: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⏰ 启动时间: ${new Date().toLocaleString('zh-CN')}`);
    console.log('='.repeat(50));
});

// 优雅关闭
process.on('SIGTERM', async () => {
    console.log('收到SIGTERM信号，开始优雅关闭...');

    // 关闭数据库连接
    await db.end();
    console.log('✅ 数据库连接已关闭');

    // 关闭Redis连接
    await redisClient.quit();
    console.log('✅ Redis连接已关闭');

    process.exit(0);
});

module.exports = app;
