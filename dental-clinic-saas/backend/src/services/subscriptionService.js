const db = require('../config/database');
const { generateId, calculateSubscriptionEndDate, generateInvoiceNumber } = require('../utils/helpers');
const moment = require('moment');

class SubscriptionService {
    // 创建订阅
    async createSubscription(tenantId, planId, paymentMethod = 'wechat') {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            // 1. 获取套餐信息
            const [plans] = await connection.query(
                'SELECT * FROM subscription_plans WHERE id = ? AND is_active = TRUE',
                [planId]
            );

            if (plans.length === 0) {
                throw new Error('套餐不存在或已下架');
            }

            const plan = plans[0];

            // 2. 计算订阅时间
            const startDate = new Date();
            const endDate = calculateSubscriptionEndDate(startDate, plan.plan_type);

            // 3. 创建订阅记录
            const subscriptionId = generateId('subscription');
            await connection.query(
                `INSERT INTO subscriptions
                (id, tenant_id, plan_id, start_date, end_date, status, auto_renew)
                VALUES (?, ?, ?, ?, ?, 'active', TRUE)`,
                [subscriptionId, tenantId, planId, startDate, endDate]
            );

            // 4. 创建账单
            const invoiceId = generateId('invoice');
            const invoiceNumber = generateInvoiceNumber();
            const dueDate = moment().add(3, 'days').toDate(); // 3天内支付

            await connection.query(
                `INSERT INTO invoices
                (id, tenant_id, subscription_id, invoice_number, amount, status, due_date, payment_method)
                VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
                [invoiceId, tenantId, subscriptionId, invoiceNumber, plan.price, dueDate, paymentMethod]
            );

            // 5. 更新租户订阅结束日期和状态
            await connection.query(
                `UPDATE tenants
                 SET subscription_end_date = ?, status = 'active'
                 WHERE id = ?`,
                [endDate, tenantId]
            );

            await connection.commit();

            return {
                subscriptionId,
                invoiceId,
                invoiceNumber,
                amount: plan.price,
                dueDate
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 续费订阅
    async renewSubscription(tenantId, planId) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            // 1. 获取当前订阅
            const [currentSubs] = await connection.query(
                `SELECT * FROM subscriptions
                 WHERE tenant_id = ? AND status = 'active'
                 ORDER BY end_date DESC
                 LIMIT 1`,
                [tenantId]
            );

            // 2. 获取套餐信息
            const [plans] = await connection.query(
                'SELECT * FROM subscription_plans WHERE id = ? AND is_active = TRUE',
                [planId]
            );

            if (plans.length === 0) {
                throw new Error('套餐不存在或已下架');
            }

            const plan = plans[0];

            // 3. 计算新的订阅时间
            let startDate;
            if (currentSubs.length > 0 && moment(currentSubs[0].end_date).isAfter(moment())) {
                // 如果当前订阅未过期，从结束日期开始续费
                startDate = new Date(currentSubs[0].end_date);
            } else {
                // 如果已过期，从现在开始
                startDate = new Date();
            }

            const endDate = calculateSubscriptionEndDate(startDate, plan.plan_type);

            // 4. 创建新的订阅记录
            const subscriptionId = generateId('subscription');
            await connection.query(
                `INSERT INTO subscriptions
                (id, tenant_id, plan_id, start_date, end_date, status, auto_renew)
                VALUES (?, ?, ?, ?, ?, 'active', TRUE)`,
                [subscriptionId, tenantId, planId, startDate, endDate]
            );

            // 5. 创建账单
            const invoiceId = generateId('invoice');
            const invoiceNumber = generateInvoiceNumber();
            const dueDate = moment().add(3, 'days').toDate();

            await connection.query(
                `INSERT INTO invoices
                (id, tenant_id, subscription_id, invoice_number, amount, status, due_date)
                VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
                [invoiceId, tenantId, subscriptionId, invoiceNumber, plan.price, dueDate]
            );

            // 6. 更新租户订阅结束日期
            await connection.query(
                `UPDATE tenants
                 SET subscription_end_date = ?, status = 'active'
                 WHERE id = ?`,
                [endDate, tenantId]
            );

            await connection.commit();

            return {
                subscriptionId,
                invoiceId,
                invoiceNumber,
                amount: plan.price,
                startDate,
                endDate
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 取消订阅（不自动续费）
    async cancelSubscription(subscriptionId) {
        const [result] = await db.query(
            `UPDATE subscriptions SET auto_renew = FALSE WHERE id = ?`,
            [subscriptionId]
        );

        return result.affectedRows > 0;
    }

    // 获取租户的订阅历史
    async getSubscriptionHistory(tenantId, page = 1, pageSize = 10) {
        const offset = (page - 1) * pageSize;

        // 查询总数
        const [countResult] = await db.query(
            'SELECT COUNT(*) as total FROM subscriptions WHERE tenant_id = ?',
            [tenantId]
        );

        const total = countResult[0].total;

        // 查询列表
        const [subscriptions] = await db.query(
            `SELECT s.*, sp.plan_name, sp.plan_type, sp.price
             FROM subscriptions s
             JOIN subscription_plans sp ON s.plan_id = sp.id
             WHERE s.tenant_id = ?
             ORDER BY s.created_at DESC
             LIMIT ? OFFSET ?`,
            [tenantId, pageSize, offset]
        );

        return {
            list: subscriptions,
            total
        };
    }

    // 获取所有套餐
    async getPlans() {
        const [plans] = await db.query(
            'SELECT * FROM subscription_plans WHERE is_active = TRUE ORDER BY price ASC'
        );

        return plans;
    }

    // 检查并处理过期订阅（定时任务调用）
    async checkExpiredSubscriptions() {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            // 1. 查找已过期但状态未更新的租户
            const [expiredTenants] = await connection.query(
                `SELECT id, tenant_name FROM tenants
                 WHERE status != 'expired'
                 AND subscription_end_date < NOW()`
            );

            console.log(`发现 ${expiredTenants.length} 个过期租户`);

            // 2. 更新租户状态为过期
            for (const tenant of expiredTenants) {
                await connection.query(
                    'UPDATE tenants SET status = ? WHERE id = ?',
                    ['expired', tenant.id]
                );

                // 记录日志
                await connection.query(
                    `INSERT INTO operation_logs (tenant_id, operation_type, operation_desc)
                     VALUES (?, 'SUBSCRIPTION_EXPIRED', ?)`,
                    [tenant.id, '订阅已过期']
                );

                console.log(`租户 ${tenant.tenant_name} 已标记为过期`);
            }

            // 3. 更新过期的订阅记录状态
            await connection.query(
                `UPDATE subscriptions
                 SET status = 'expired'
                 WHERE status = 'active' AND end_date < NOW()`
            );

            // 4. 更新逾期未支付的账单
            await connection.query(
                `UPDATE invoices
                 SET status = 'overdue'
                 WHERE status = 'pending' AND due_date < NOW()`
            );

            await connection.commit();

            return {
                expiredCount: expiredTenants.length
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 自动续费处理（定时任务调用）
    async processAutoRenew() {
        const connection = await db.getConnection();

        try {
            // 查找即将过期（3天内）且自动续费的订阅
            const [subscriptions] = await connection.query(
                `SELECT s.*, t.tenant_name
                 FROM subscriptions s
                 JOIN tenants t ON s.tenant_id = t.id
                 WHERE s.status = 'active'
                 AND s.auto_renew = TRUE
                 AND s.end_date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)
                 AND NOT EXISTS (
                     SELECT 1 FROM subscriptions s2
                     WHERE s2.tenant_id = s.tenant_id
                     AND s2.start_date >= s.end_date
                 )`
            );

            console.log(`发现 ${subscriptions.length} 个需要自动续费的订阅`);

            const results = [];

            for (const subscription of subscriptions) {
                try {
                    // 自动续费（使用相同的套餐）
                    const result = await this.renewSubscription(subscription.tenant_id, subscription.plan_id);
                    results.push({
                        tenantId: subscription.tenant_id,
                        success: true,
                        result
                    });

                    console.log(`租户 ${subscription.tenant_name} 自动续费成功`);
                } catch (error) {
                    console.error(`租户 ${subscription.tenant_name} 自动续费失败:`, error.message);
                    results.push({
                        tenantId: subscription.tenant_id,
                        success: false,
                        error: error.message
                    });
                }
            }

            return results;
        } catch (error) {
            throw error;
        }
    }
}

module.exports = new SubscriptionService();
