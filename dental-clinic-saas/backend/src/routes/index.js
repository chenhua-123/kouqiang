const express = require('express');
const router = express.Router();

// 导入中间件
const { authenticateToken, requireSuperAdmin, requireAdmin } = require('../middleware/auth');
const { validateTenant } = require('../middleware/tenant');

// 导入控制器
const tenantController = require('../controllers/tenantController');

// ============================================
// 公开路由（无需认证）
// ============================================

// 健康检查
router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'API服务运行正常',
        timestamp: new Date().toISOString()
    });
});

// 租户注册
router.post('/tenants/register', tenantController.create);

// ============================================
// 超级管理员路由
// ============================================

// 租户管理
router.get('/admin/tenants', authenticateToken, requireSuperAdmin, tenantController.getList);
router.get('/admin/tenants/:id', authenticateToken, requireSuperAdmin, tenantController.getById);
router.put('/admin/tenants/:id', authenticateToken, requireSuperAdmin, tenantController.update);
router.post('/admin/tenants/:id/suspend', authenticateToken, requireSuperAdmin, tenantController.suspend);
router.post('/admin/tenants/:id/activate', authenticateToken, requireSuperAdmin, tenantController.activate);
router.delete('/admin/tenants/:id', authenticateToken, requireSuperAdmin, tenantController.delete);

// ============================================
// 租户路由（需要租户验证）
// ============================================

// 租户信息
router.get('/tenants/me', authenticateToken, validateTenant, tenantController.getById);
router.put('/tenants/me', authenticateToken, validateTenant, tenantController.update);
router.get('/tenants/stats', authenticateToken, validateTenant, tenantController.getStats);

// 注意：其他路由（医生、患者、预约等）将在各自的路由文件中定义
// 这里只展示核心路由结构

module.exports = router;
