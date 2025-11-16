const db = require('../config/database');
const { generateId } = require('../utils/helpers');
const axios = require('axios');
const crypto = require('crypto');

class PaymentService {
    // 创建支付订单
    async createPayment(paymentData) {
        const {
            tenantId,
            patientId,
            appointmentId,
            paymentType,
            amount,
            paymentMethod,
            description
        } = paymentData;

        const paymentId = generateId('payment');

        await db.query(
            `INSERT INTO payments
            (id, tenant_id, patient_id, appointment_id, payment_type, amount, payment_method, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [paymentId, tenantId, patientId, appointmentId, paymentType, amount, paymentMethod]
        );

        return {
            paymentId,
            amount
        };
    }

    // 微信支付 - JSAPI支付（小程序）
    async createWechatPayment(paymentId, openid, description) {
        try {
            // 获取支付信息
            const [payments] = await db.query(
                'SELECT * FROM payments WHERE id = ?',
                [paymentId]
            );

            if (payments.length === 0) {
                throw new Error('支付记录不存在');
            }

            const payment = payments[0];

            // 微信支付参数
            const params = {
                appid: process.env.WECHAT_APPID,
                mchid: process.env.WECHAT_PAY_MCHID,
                description: description || '口腔医院服务费用',
                out_trade_no: paymentId, // 商户订单号
                notify_url: `${process.env.API_BASE_URL}/api/payment/wechat/notify`,
                amount: {
                    total: Math.round(parseFloat(payment.amount) * 100), // 转换为分
                    currency: 'CNY'
                },
                payer: {
                    openid: openid
                }
            };

            // 调用微信支付API
            // 注意：这里需要使用微信支付的SDK或自行实现签名逻辑
            const response = await this.callWechatPayAPI('/v3/pay/transactions/jsapi', params);

            // 更新支付记录的交易ID
            await db.query(
                'UPDATE payments SET transaction_id = ? WHERE id = ?',
                [response.prepay_id, paymentId]
            );

            // 生成小程序调起支付的参数
            const payParams = this.generateWechatPayParams(response.prepay_id);

            return {
                paymentId,
                ...payParams
            };
        } catch (error) {
            console.error('微信支付创建失败:', error);
            throw error;
        }
    }

    // 微信支付API调用（简化版，实际需要完整的签名逻辑）
    async callWechatPayAPI(url, data) {
        // 注意：实际项目中需要使用微信支付SDK或实现完整的签名验证
        // 这里仅为示例代码
        const apiUrl = `https://api.mch.weixin.qq.com${url}`;

        try {
            const response = await axios.post(apiUrl, data, {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                    // 还需要添加签名等认证信息
                }
            });

            return response.data;
        } catch (error) {
            throw new Error(`微信支付API调用失败: ${error.message}`);
        }
    }

    // 生成微信支付小程序调起支付的参数
    generateWechatPayParams(prepayId) {
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const nonceStr = crypto.randomBytes(16).toString('hex');
        const packageStr = `prepay_id=${prepayId}`;

        // 生成签名
        const signStr = `${process.env.WECHAT_APPID}\n${timestamp}\n${nonceStr}\n${packageStr}\n`;
        const sign = crypto
            .createHash('sha256')
            .update(signStr)
            .digest('hex')
            .toUpperCase();

        return {
            timeStamp: timestamp,
            nonceStr: nonceStr,
            package: packageStr,
            signType: 'RSA',
            paySign: sign
        };
    }

    // 微信支付回调处理
    async handleWechatCallback(callbackData) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const { out_trade_no, transaction_id, trade_state } = callbackData;

            if (trade_state === 'SUCCESS') {
                // 更新支付状态
                await connection.query(
                    `UPDATE payments
                     SET status = 'completed', transaction_id = ?, paid_at = NOW()
                     WHERE id = ? AND status = 'pending'`,
                    [transaction_id, out_trade_no]
                );

                // 如果是订阅支付，更新账单状态
                const [payments] = await connection.query(
                    'SELECT * FROM payments WHERE id = ?',
                    [out_trade_no]
                );

                if (payments.length > 0 && payments[0].payment_type === 'subscription') {
                    // 查找关联的账单
                    const [invoices] = await connection.query(
                        `SELECT * FROM invoices
                         WHERE tenant_id = ? AND status = 'pending'
                         ORDER BY created_at DESC LIMIT 1`,
                        [payments[0].tenant_id]
                    );

                    if (invoices.length > 0) {
                        await connection.query(
                            `UPDATE invoices
                             SET status = 'paid', paid_at = NOW(), transaction_id = ?, payment_method = 'wechat'
                             WHERE id = ?`,
                            [transaction_id, invoices[0].id]
                        );
                    }
                }
            }

            await connection.commit();

            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 支付宝支付
    async createAlipayPayment(paymentId, description) {
        try {
            // 获取支付信息
            const [payments] = await db.query(
                'SELECT * FROM payments WHERE id = ?',
                [paymentId]
            );

            if (payments.length === 0) {
                throw new Error('支付记录不存在');
            }

            const payment = payments[0];

            // 支付宝支付参数
            const params = {
                app_id: process.env.ALIPAY_APPID,
                method: 'alipay.trade.create',
                charset: 'utf-8',
                sign_type: 'RSA2',
                timestamp: new Date().toISOString(),
                version: '1.0',
                notify_url: `${process.env.API_BASE_URL}/api/payment/alipay/notify`,
                biz_content: JSON.stringify({
                    out_trade_no: paymentId,
                    total_amount: parseFloat(payment.amount).toFixed(2),
                    subject: description || '口腔医院服务费用',
                    product_code: 'QUICK_MSECURITY_PAY'
                })
            };

            // 生成签名
            const sign = this.generateAlipaySign(params);
            params.sign = sign;

            // 调用支付宝API
            // 注意：实际项目中需要使用支付宝SDK
            const response = await this.callAlipayAPI(params);

            return {
                paymentId,
                orderString: response
            };
        } catch (error) {
            console.error('支付宝支付创建失败:', error);
            throw error;
        }
    }

    // 生成支付宝签名（简化版）
    generateAlipaySign(params) {
        // 注意：实际项目中需要使用支付宝SDK实现完整的签名逻辑
        const sortedParams = Object.keys(params)
            .filter(key => key !== 'sign')
            .sort()
            .map(key => `${key}=${params[key]}`)
            .join('&');

        const sign = crypto
            .createSign('RSA-SHA256')
            .update(sortedParams)
            .sign(process.env.ALIPAY_PRIVATE_KEY, 'base64');

        return sign;
    }

    // 调用支付宝API
    async callAlipayAPI(params) {
        try {
            const response = await axios.post(
                process.env.ALIPAY_GATEWAY,
                null,
                { params }
            );

            return response.data;
        } catch (error) {
            throw new Error(`支付宝API调用失败: ${error.message}`);
        }
    }

    // 支付宝回调处理
    async handleAlipayCallback(callbackData) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const { out_trade_no, trade_no, trade_status } = callbackData;

            if (trade_status === 'TRADE_SUCCESS') {
                // 更新支付状态
                await connection.query(
                    `UPDATE payments
                     SET status = 'completed', transaction_id = ?, paid_at = NOW()
                     WHERE id = ? AND status = 'pending'`,
                    [trade_no, out_trade_no]
                );
            }

            await connection.commit();

            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 查询支付状态
    async getPaymentStatus(paymentId) {
        const [payments] = await db.query(
            'SELECT * FROM payments WHERE id = ?',
            [paymentId]
        );

        if (payments.length === 0) {
            throw new Error('支付记录不存在');
        }

        return payments[0];
    }

    // 退款
    async refundPayment(paymentId, refundReason) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const [payments] = await connection.query(
                'SELECT * FROM payments WHERE id = ? AND status = "completed"',
                [paymentId]
            );

            if (payments.length === 0) {
                throw new Error('支付记录不存在或状态不正确');
            }

            const payment = payments[0];

            // 调用第三方退款API（这里省略具体实现）
            // ...

            // 更新支付状态
            await connection.query(
                `UPDATE payments
                 SET status = 'refunded', refunded_at = NOW(), refund_reason = ?
                 WHERE id = ?`,
                [refundReason, paymentId]
            );

            await connection.commit();

            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 获取支付记录列表
    async getPaymentList(tenantId, filters = {}, page = 1, pageSize = 10) {
        const offset = (page - 1) * pageSize;
        let whereConditions = ['tenant_id = ?'];
        let params = [tenantId];

        if (filters.status) {
            whereConditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.paymentType) {
            whereConditions.push('payment_type = ?');
            params.push(filters.paymentType);
        }

        if (filters.startDate && filters.endDate) {
            whereConditions.push('created_at BETWEEN ? AND ?');
            params.push(filters.startDate, filters.endDate);
        }

        const whereClause = whereConditions.join(' AND ');

        // 查询总数
        const [countResult] = await db.query(
            `SELECT COUNT(*) as total FROM payments WHERE ${whereClause}`,
            params
        );

        const total = countResult[0].total;

        // 查询列表
        const [payments] = await db.query(
            `SELECT p.*, u.real_name as patient_name
             FROM payments p
             LEFT JOIN patients pt ON p.patient_id = pt.id
             LEFT JOIN users u ON pt.user_id = u.id
             WHERE ${whereClause}
             ORDER BY p.created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, pageSize, offset]
        );

        return {
            list: payments,
            total
        };
    }
}

module.exports = new PaymentService();
