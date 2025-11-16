const db = require('../config/database');
const { generateId, calculateSubscriptionEndDate, generateInvoiceNumber, hashPassword } = require('../utils/helpers');
const moment = require('moment');

class TenantService {
    // 创建新租户（注册）
    async createTenant(tenantData) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const tenantId = generateId('tenant');
            const trialDays = parseInt(process.env.DEFAULT_TRIAL_DAYS) || 30;
            const trialEndDate = moment().add(trialDays, 'days').toDate();

            // 1. 创建租户
            await connection.query(
                `INSERT INTO tenants
                (id, tenant_name, contact_name, contact_phone, contact_email, address, status, trial_end_date, subscription_end_date)
                VALUES (?, ?, ?, ?, ?, ?, 'trial', ?, ?)`,
                [
                    tenantId,
                    tenantData.tenant_name,
                    tenantData.contact_name,
                    tenantData.contact_phone,
                    tenantData.contact_email,
                    tenantData.address || null,
                    trialEndDate,
                    trialEndDate
                ]
            );

            // 2. 创建租户管理员账号
            const adminUserId = generateId('user');
            const hashedPassword = await hashPassword(tenantData.password || 'Dental@123');

            await connection.query(
                `INSERT INTO users
                (id, tenant_id, username, password, real_name, phone, role, status)
                VALUES (?, ?, ?, ?, ?, ?, 'tenant_admin', 'active')`,
                [
                    adminUserId,
                    tenantId,
                    tenantData.contact_phone, // 使用手机号作为用户名
                    hashedPassword,
                    tenantData.contact_name,
                    tenantData.contact_phone
                ]
            );

            await connection.commit();

            return {
                tenantId,
                adminUserId,
                trialEndDate
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 获取租户列表（超级管理员）
    async getTenantList(page = 1, pageSize = 10, filters = {}) {
        const offset = (page - 1) * pageSize;
        let whereConditions = [];
        let params = [];

        if (filters.status) {
            whereConditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.keyword) {
            whereConditions.push('(tenant_name LIKE ? OR contact_name LIKE ? OR contact_phone LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // 查询总数
        const [countResult] = await db.query(
            `SELECT COUNT(*) as total FROM tenants ${whereClause}`,
            params
        );

        const total = countResult[0].total;

        // 查询列表
        const [tenants] = await db.query(
            `SELECT
                t.*,
                (SELECT COUNT(*) FROM users WHERE tenant_id = t.id AND role = 'doctor') as doctor_count,
                (SELECT COUNT(*) FROM patients WHERE tenant_id = t.id) as patient_count,
                (SELECT COUNT(*) FROM appointments WHERE tenant_id = t.id) as appointment_count
            FROM tenants t
            ${whereClause}
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?`,
            [...params, pageSize, offset]
        );

        return {
            list: tenants,
            total
        };
    }

    // 获取租户详情
    async getTenantById(tenantId) {
        const [tenants] = await db.query(
            `SELECT * FROM tenants WHERE id = ?`,
            [tenantId]
        );

        if (tenants.length === 0) {
            throw new Error('租户不存在');
        }

        // 获取当前订阅信息
        const [subscriptions] = await db.query(
            `SELECT s.*, sp.plan_name, sp.plan_type, sp.price
             FROM subscriptions s
             JOIN subscription_plans sp ON s.plan_id = sp.id
             WHERE s.tenant_id = ? AND s.status = 'active'
             ORDER BY s.end_date DESC
             LIMIT 1`,
            [tenantId]
        );

        return {
            ...tenants[0],
            currentSubscription: subscriptions.length > 0 ? subscriptions[0] : null
        };
    }

    // 更新租户信息
    async updateTenant(tenantId, updateData) {
        const allowedFields = ['tenant_name', 'contact_name', 'contact_phone', 'contact_email', 'address', 'logo_url'];
        const updates = [];
        const params = [];

        for (const field of allowedFields) {
            if (updateData[field] !== undefined) {
                updates.push(`${field} = ?`);
                params.push(updateData[field]);
            }
        }

        if (updates.length === 0) {
            throw new Error('没有需要更新的字段');
        }

        params.push(tenantId);

        const [result] = await db.query(
            `UPDATE tenants SET ${updates.join(', ')} WHERE id = ?`,
            params
        );

        return result.affectedRows > 0;
    }

    // 暂停租户
    async suspendTenant(tenantId, reason) {
        const [result] = await db.query(
            `UPDATE tenants SET status = 'suspended' WHERE id = ?`,
            [tenantId]
        );

        // 记录日志
        if (result.affectedRows > 0) {
            await db.query(
                `INSERT INTO operation_logs (tenant_id, operation_type, operation_desc)
                 VALUES (?, 'SUSPEND_TENANT', ?)`,
                [tenantId, reason || '管理员暂停']
            );
        }

        return result.affectedRows > 0;
    }

    // 激活租户
    async activateTenant(tenantId) {
        const [result] = await db.query(
            `UPDATE tenants SET status = 'active' WHERE id = ?`,
            [tenantId]
        );

        // 记录日志
        if (result.affectedRows > 0) {
            await db.query(
                `INSERT INTO operation_logs (tenant_id, operation_type, operation_desc)
                 VALUES (?, 'ACTIVATE_TENANT', ?)`,
                [tenantId, '管理员激活']
            );
        }

        return result.affectedRows > 0;
    }

    // 删除租户
    async deleteTenant(tenantId) {
        // 注意：由于设置了外键级联删除，删除租户会自动删除相关数据
        const [result] = await db.query(
            `DELETE FROM tenants WHERE id = ?`,
            [tenantId]
        );

        return result.affectedRows > 0;
    }

    // 获取租户统计信息
    async getTenantStats(tenantId) {
        const [stats] = await db.query(
            `SELECT
                (SELECT COUNT(*) FROM users WHERE tenant_id = ? AND role = 'doctor') as doctor_count,
                (SELECT COUNT(*) FROM patients WHERE tenant_id = ?) as patient_count,
                (SELECT COUNT(*) FROM appointments WHERE tenant_id = ? AND status != 'cancelled') as appointment_count,
                (SELECT COUNT(*) FROM appointments WHERE tenant_id = ? AND appointment_date = CURDATE()) as today_appointment_count,
                (SELECT SUM(amount) FROM payments WHERE tenant_id = ? AND status = 'completed') as total_revenue
            FROM DUAL`,
            [tenantId, tenantId, tenantId, tenantId, tenantId]
        );

        return stats[0];
    }
}

module.exports = new TenantService();
