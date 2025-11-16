const tenantService = require('../services/tenantService');
const { success, error, paginate } = require('../utils/response');

class TenantController {
    // 创建租户（注册）
    async create(req, res) {
        try {
            const result = await tenantService.createTenant(req.body);
            return success(res, result, '租户创建成功', 201);
        } catch (err) {
            console.error('创建租户失败:', err);
            return error(res, err.message || '创建租户失败', 500);
        }
    }

    // 获取租户列表（超级管理员）
    async getList(req, res) {
        try {
            const { page = 1, pageSize = 10, status, keyword } = req.query;

            const result = await tenantService.getTenantList(
                parseInt(page),
                parseInt(pageSize),
                { status, keyword }
            );

            return paginate(res, result.list, result.total, page, pageSize);
        } catch (err) {
            console.error('获取租户列表失败:', err);
            return error(res, err.message || '获取租户列表失败', 500);
        }
    }

    // 获取租户详情
    async getById(req, res) {
        try {
            const { id } = req.params;
            const result = await tenantService.getTenantById(id);
            return success(res, result);
        } catch (err) {
            console.error('获取租户详情失败:', err);
            return error(res, err.message || '获取租户详情失败', 500);
        }
    }

    // 更新租户信息
    async update(req, res) {
        try {
            const { id } = req.params;
            await tenantService.updateTenant(id, req.body);
            return success(res, null, '更新成功');
        } catch (err) {
            console.error('更新租户失败:', err);
            return error(res, err.message || '更新租户失败', 500);
        }
    }

    // 暂停租户
    async suspend(req, res) {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            await tenantService.suspendTenant(id, reason);
            return success(res, null, '租户已暂停');
        } catch (err) {
            console.error('暂停租户失败:', err);
            return error(res, err.message || '暂停租户失败', 500);
        }
    }

    // 激活租户
    async activate(req, res) {
        try {
            const { id } = req.params;
            await tenantService.activateTenant(id);
            return success(res, null, '租户已激活');
        } catch (err) {
            console.error('激活租户失败:', err);
            return error(res, err.message || '激活租户失败', 500);
        }
    }

    // 删除租户
    async delete(req, res) {
        try {
            const { id } = req.params;
            await tenantService.deleteTenant(id);
            return success(res, null, '租户已删除');
        } catch (err) {
            console.error('删除租户失败:', err);
            return error(res, err.message || '删除租户失败', 500);
        }
    }

    // 获取租户统计
    async getStats(req, res) {
        try {
            const tenantId = req.user.tenant_id || req.params.id;
            const result = await tenantService.getTenantStats(tenantId);
            return success(res, result);
        } catch (err) {
            console.error('获取租户统计失败:', err);
            return error(res, err.message || '获取租户统计失败', 500);
        }
    }
}

module.exports = new TenantController();
