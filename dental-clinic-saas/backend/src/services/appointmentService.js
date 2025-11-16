const db = require('../config/database');
const { generateId } = require('../utils/helpers');
const moment = require('moment');

class AppointmentService {
    // 创建预约
    async createAppointment(appointmentData) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const {
                tenantId,
                patientId,
                doctorId,
                scheduleId,
                serviceId,
                appointmentDate,
                appointmentTime,
                symptoms
            } = appointmentData;

            // 1. 检查排班是否可用
            if (scheduleId) {
                const [schedules] = await connection.query(
                    `SELECT * FROM schedules
                     WHERE id = ? AND status = 'available'
                     AND booked_count < max_appointments`,
                    [scheduleId]
                );

                if (schedules.length === 0) {
                    throw new Error('该时段已满或不可用');
                }

                // 更新排班的预约数
                await connection.query(
                    `UPDATE schedules
                     SET booked_count = booked_count + 1
                     WHERE id = ?`,
                    [scheduleId]
                );

                // 检查是否已满
                const schedule = schedules[0];
                if (schedule.booked_count + 1 >= schedule.max_appointments) {
                    await connection.query(
                        `UPDATE schedules SET status = 'full' WHERE id = ?`,
                        [scheduleId]
                    );
                }
            }

            // 2. 生成排队号
            const [queueResult] = await connection.query(
                `SELECT COALESCE(MAX(queue_number), 0) + 1 as next_queue
                 FROM appointments
                 WHERE tenant_id = ? AND appointment_date = ? AND doctor_id = ?`,
                [tenantId, appointmentDate, doctorId]
            );

            const queueNumber = queueResult[0].next_queue;

            // 3. 创建预约记录
            const appointmentId = generateId('appointment');

            await connection.query(
                `INSERT INTO appointments
                (id, tenant_id, patient_id, doctor_id, schedule_id, service_id,
                 appointment_date, appointment_time, status, queue_number, symptoms)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
                [
                    appointmentId,
                    tenantId,
                    patientId,
                    doctorId,
                    scheduleId,
                    serviceId,
                    appointmentDate,
                    appointmentTime,
                    queueNumber,
                    symptoms
                ]
            );

            await connection.commit();

            return {
                appointmentId,
                queueNumber
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    // 获取预约列表
    async getAppointmentList(tenantId, filters = {}, page = 1, pageSize = 10) {
        const offset = (page - 1) * pageSize;
        let whereConditions = ['a.tenant_id = ?'];
        let params = [tenantId];

        if (filters.doctorId) {
            whereConditions.push('a.doctor_id = ?');
            params.push(filters.doctorId);
        }

        if (filters.patientId) {
            whereConditions.push('a.patient_id = ?');
            params.push(filters.patientId);
        }

        if (filters.status) {
            whereConditions.push('a.status = ?');
            params.push(filters.status);
        }

        if (filters.date) {
            whereConditions.push('a.appointment_date = ?');
            params.push(filters.date);
        }

        const whereClause = whereConditions.join(' AND ');

        // 查询总数
        const [countResult] = await db.query(
            `SELECT COUNT(*) as total FROM appointments a WHERE ${whereClause}`,
            params
        );

        const total = countResult[0].total;

        // 查询列表
        const [appointments] = await db.query(
            `SELECT
                a.*,
                u_p.real_name as patient_name,
                u_p.phone as patient_phone,
                u_d.real_name as doctor_name,
                d.title as doctor_title,
                s.service_name,
                s.price as service_price
             FROM appointments a
             LEFT JOIN patients p ON a.patient_id = p.id
             LEFT JOIN users u_p ON p.user_id = u_p.id
             LEFT JOIN doctors d ON a.doctor_id = d.id
             LEFT JOIN users u_d ON d.user_id = u_d.id
             LEFT JOIN services s ON a.service_id = s.id
             WHERE ${whereClause}
             ORDER BY a.appointment_date DESC, a.appointment_time DESC
             LIMIT ? OFFSET ?`,
            [...params, pageSize, offset]
        );

        return {
            list: appointments,
            total
        };
    }

    // 获取预约详情
    async getAppointmentById(appointmentId) {
        const [appointments] = await db.query(
            `SELECT
                a.*,
                u_p.real_name as patient_name,
                u_p.phone as patient_phone,
                p.id_card, p.gender, p.birth_date,
                u_d.real_name as doctor_name,
                d.title as doctor_title,
                s.service_name,
                s.price as service_price
             FROM appointments a
             LEFT JOIN patients p ON a.patient_id = p.id
             LEFT JOIN users u_p ON p.user_id = u_p.id
             LEFT JOIN doctors d ON a.doctor_id = d.id
             LEFT JOIN users u_d ON d.user_id = u_d.id
             LEFT JOIN services s ON a.service_id = s.id
             WHERE a.id = ?`,
            [appointmentId]
        );

        if (appointments.length === 0) {
            throw new Error('预约不存在');
        }

        return appointments[0];
    }

    // 更新预约状态
    async updateAppointmentStatus(appointmentId, status) {
        const [result] = await db.query(
            `UPDATE appointments SET status = ? WHERE id = ?`,
            [status, appointmentId]
        );

        return result.affectedRows > 0;
    }

    // 取消预约
    async cancelAppointment(appointmentId, cancelReason) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            // 1. 获取预约信息
            const [appointments] = await connection.query(
                'SELECT * FROM appointments WHERE id = ?',
                [appointmentId]
            );

            if (appointments.length === 0) {
                throw new Error('预约不存在');
            }

            const appointment = appointments[0];

            // 2. 更新预约状态
            await connection.query(
                `UPDATE appointments
                 SET status = 'cancelled', notes = CONCAT(COALESCE(notes, ''), '\n取消原因: ', ?)
                 WHERE id = ?`,
                [cancelReason || '用户取消', appointmentId]
            );

            // 3. 释放排班的预约数
            if (appointment.schedule_id) {
                await connection.query(
                    `UPDATE schedules
                     SET booked_count = booked_count - 1,
                         status = CASE
                             WHEN booked_count - 1 < max_appointments THEN 'available'
                             ELSE status
                         END
                     WHERE id = ?`,
                    [appointment.schedule_id]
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

    // 完成预约（添加诊断和治疗信息）
    async completeAppointment(appointmentId, completionData) {
        const { diagnosis, treatment, notes } = completionData;

        const [result] = await db.query(
            `UPDATE appointments
             SET status = 'completed', diagnosis = ?, treatment = ?, notes = ?
             WHERE id = ?`,
            [diagnosis, treatment, notes, appointmentId]
        );

        return result.affectedRows > 0;
    }

    // 获取今日预约统计
    async getTodayStats(tenantId, doctorId = null) {
        let query = `
            SELECT
                COUNT(*) as total_count,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_count,
                SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count
            FROM appointments
            WHERE tenant_id = ? AND appointment_date = CURDATE()
        `;

        const params = [tenantId];

        if (doctorId) {
            query += ' AND doctor_id = ?';
            params.push(doctorId);
        }

        const [stats] = await db.query(query, params);

        return stats[0];
    }
}

module.exports = new AppointmentService();
