const db = require('../config/database');
const redisClient = require('../config/redis');

// 租户验证中间件 - 验证租户是否有效且未过期
const validateTenant = async (req, res, next) => {
    try {
        // 超级管理员跳过租户验证
        if (req.user && req.user.role === 'super_admin') {
            return next();
        }

        const tenantId = req.user?.tenant_id || req.headers['x-tenant-id'];

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: '缺少租户信息'
            });
        }

        // 先从Redis缓存中获取租户信息
        const cacheKey = `tenant:${tenantId}`;
        let tenant = await redisClient.get(cacheKey);

        if (tenant) {
            tenant = JSON.parse(tenant);
        } else {
            // 从数据库查询租户信息
            const [tenants] = await db.query(
                `SELECT id, tenant_name, status, subscription_end_date
                 FROM tenants
                 WHERE id = ?`,
                [tenantId]
            );

            if (tenants.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '租户不存在'
                });
            }

            tenant = tenants[0];

            // 缓存租户信息（5分钟）
            await redisClient.setEx(cacheKey, 300, JSON.stringify(tenant));
        }

        // 检查租户状态
        if (tenant.status === 'suspended') {
            return res.status(403).json({
                success: false,
                message: '账户已被暂停，请联系管理员'
            });
        }

        if (tenant.status === 'expired') {
            return res.status(403).json({
                success: false,
                message: '订阅已过期，请续费后继续使用',
                errorCode: 'SUBSCRIPTION_EXPIRED'
            });
        }

        // 检查订阅是否过期
        if (tenant.subscription_end_date) {
            const endDate = new Date(tenant.subscription_end_date);
            const now = new Date();

            if (now > endDate) {
                // 更新租户状态为过期
                await db.query(
                    'UPDATE tenants SET status = ? WHERE id = ?',
                    ['expired', tenantId]
                );

                // 清除缓存
                await redisClient.del(cacheKey);

                return res.status(403).json({
                    success: false,
                    message: '订阅已过期，请续费后继续使用',
                    errorCode: 'SUBSCRIPTION_EXPIRED'
                });
            }
        }

        // 将租户信息附加到请求对象
        req.tenant = tenant;
        req.tenantId = tenantId;

        next();
    } catch (error) {
        console.error('租户验证失败:', error);
        return res.status(500).json({
            success: false,
            message: '租户验证失败'
        });
    }
};

// 检查租户功能权限
const checkTenantFeature = (feature) => {
    return async (req, res, next) => {
        try {
            const tenantId = req.tenantId;

            if (!tenantId) {
                return res.status(400).json({
                    success: false,
                    message: '缺少租户信息'
                });
            }

            // 查询租户的订阅套餐
            const [subscriptions] = await db.query(
                `SELECT sp.features
                 FROM subscriptions s
                 JOIN subscription_plans sp ON s.plan_id = sp.id
                 WHERE s.tenant_id = ? AND s.status = 'active'
                 ORDER BY s.end_date DESC
                 LIMIT 1`,
                [tenantId]
            );

            if (subscriptions.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: '无有效订阅'
                });
            }

            const features = JSON.parse(subscriptions[0].features);

            if (!features.features || !features.features.includes(feature)) {
                return res.status(403).json({
                    success: false,
                    message: `当前套餐不支持此功能，请升级套餐`,
                    requiredFeature: feature
                });
            }

            next();
        } catch (error) {
            console.error('功能权限检查失败:', error);
            return res.status(500).json({
                success: false,
                message: '功能权限检查失败'
            });
        }
    };
};

module.exports = {
    validateTenant,
    checkTenantFeature
};
