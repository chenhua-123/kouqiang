const jwt = require('jsonwebtoken');
const db = require('../config/database');

// JWT验证中间件
const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                success: false,
                message: '未提供认证令牌'
            });
        }

        // 验证token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 查询用户信息
        const [users] = await db.query(
            'SELECT id, tenant_id, username, real_name, role, status FROM users WHERE id = ?',
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: '用户不存在'
            });
        }

        const user = users[0];

        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: '账号已被禁用'
            });
        }

        // 将用户信息附加到请求对象
        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: '令牌已过期'
            });
        }
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: '无效的令牌'
            });
        }
        return res.status(500).json({
            success: false,
            message: '认证失败'
        });
    }
};

// 角色验证中间件
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: '未认证'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: '权限不足'
            });
        }

        next();
    };
};

// 超级管理员验证
const requireSuperAdmin = requireRole('super_admin');

// 租户管理员或超级管理员验证
const requireAdmin = requireRole('super_admin', 'tenant_admin');

module.exports = {
    authenticateToken,
    requireRole,
    requireSuperAdmin,
    requireAdmin
};
